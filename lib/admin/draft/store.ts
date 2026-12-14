import "server-only";

import { BlobPreconditionFailedError, get, put } from "@vercel/blob";

import { readPublishedTechnologies } from "@/lib/published-technologies";
import {
  catalogAllowsNewReferences,
  catalogIndex,
  TechnologyCatalogError,
} from "@/lib/technology-catalog";

import {
  parseExperienceDraft,
  publishedExperienceDraft,
  type ExperienceDraftContent,
} from "@/lib/experiences";

import {
  DRAFT_MAX_BYTES,
  type DraftSnapshot,
  type DraftWrite,
} from "./contract";

const BLOB_PATH = "portfolio-admin/v1/drafts/experiences.json";
const shaPattern = /^[a-f0-9]{40}$/;
const revisionPattern = /^[a-f0-9-]{36}$/;

type DraftRecord = {
  version: 1;
  revision: string;
  baseSha: string;
  updatedAt: string;
  content: ExperienceDraftContent | null;
};

type StoredDraft = { record: DraftRecord; etag: string };

export function draftConfig(env: NodeJS.ProcessEnv = process.env) {
  const token = env.ADMIN_DRAFT_BLOB_TOKEN;
  const baseSha = env.VERCEL
    ? env.VERCEL_GIT_COMMIT_SHA
    : env.ADMIN_DRAFT_BASE_SHA;
  return token && baseSha && shaPattern.test(baseSha)
    ? { token, baseSha }
    : null;
}

type StoreConfig = NonNullable<ReturnType<typeof draftConfig>>;

function asObject(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Expected a draft object");
  }
  return value as Record<string, unknown>;
}

export async function readDraftJson(
  stream: ReadableStream<Uint8Array> | null,
  maxBytes = DRAFT_MAX_BYTES
): Promise<unknown> {
  if (!stream) throw new Error("Empty draft body");
  const reader = stream.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let bytes = 0;
  let json = "";
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBytes) {
        await reader.cancel();
        throw new Error("Draft exceeds maximum size");
      }
      json += decoder.decode(value, { stream: true });
    }
    return JSON.parse(json + decoder.decode());
  } finally {
    reader.releaseLock();
  }
}

export function parseDraftWrite(value: unknown): DraftWrite {
  const { operation, revision, baseSha, content } = asObject(value);
  if (
    (revision !== null &&
      (typeof revision !== "string" || !revisionPattern.test(revision))) ||
    typeof baseSha !== "string" ||
    !shaPattern.test(baseSha)
  ) {
    throw new Error("Invalid draft revision or base");
  }

  if (operation === "save") {
    const parsed = parseExperienceDraft(content);
    if (
      new TextEncoder().encode(JSON.stringify(parsed)).byteLength >
      DRAFT_MAX_BYTES
    ) {
      throw new Error("Draft exceeds maximum size");
    }
    return { operation, revision, baseSha, content: parsed };
  }
  if (operation === "discard") return { operation, revision, baseSha };
  throw new Error("Invalid draft operation");
}

function parseRecord(value: unknown): DraftRecord {
  const { version, revision, baseSha, updatedAt, content } = asObject(value);
  if (
    version !== 1 ||
    typeof revision !== "string" ||
    !revisionPattern.test(revision) ||
    typeof baseSha !== "string" ||
    !shaPattern.test(baseSha) ||
    typeof updatedAt !== "string" ||
    !Number.isFinite(Date.parse(updatedAt))
  ) {
    throw new Error("Invalid stored draft");
  }
  return {
    version,
    revision,
    baseSha,
    updatedAt,
    content: content === null ? null : parseExperienceDraft(content),
  };
}

async function loadDraft(token: string): Promise<StoredDraft | null> {
  const result = await get(BLOB_PATH, {
    access: "private",
    token,
    useCache: false,
    abortSignal: AbortSignal.timeout(4_000),
  });
  if (!result) return null;

  if (result.statusCode !== 200 || !result.blob.etag) {
    throw new Error("Unable to read the current draft");
  }
  const record = await readDraftJson(result.stream, DRAFT_MAX_BYTES + 2_048);
  return { record: parseRecord(record), etag: result.blob.etag };
}

function snapshot(draft: DraftRecord | null, baseSha: string): DraftSnapshot {
  return {
    revision: draft?.revision ?? null,
    baseSha: draft?.content ? draft.baseSha : baseSha,
    updatedAt: draft?.content ? draft.updatedAt : null,
    content: draft?.content ?? publishedExperienceDraft(),
    persisted: Boolean(draft?.content),
  };
}

export async function readDraft(config: StoreConfig) {
  const current = await loadDraft(config.token);
  return snapshot(current?.record ?? null, config.baseSha);
}

function validateExperienceTechnologies(
  next: ExperienceDraftContent,
  previous: ExperienceDraftContent
) {
  const index = catalogIndex(readPublishedTechnologies().items);
  const prior = new Map(
    previous.experiences.map((entry) => [entry.id, entry.technologies])
  );
  for (const entry of next.experiences) {
    if (
      !catalogAllowsNewReferences(
        entry.technologies,
        prior.get(entry.id) ?? [],
        index
      )
    )
      throw new TechnologyCatalogError(
        "Selecione apenas tecnologias ativas para novos usos."
      );
  }
}

export async function writeDraft(
  config: StoreConfig,
  change: DraftWrite
): Promise<DraftSnapshot | null> {
  const current = await loadDraft(config.token);
  const existing = snapshot(current?.record ?? null, config.baseSha);
  if (
    existing.revision !== change.revision ||
    existing.baseSha !== change.baseSha
  ) {
    return null;
  }
  if (change.operation === "discard" && !existing.persisted) return existing;

  if (change.operation === "save")
    validateExperienceTechnologies(change.content, existing.content);

  const record: DraftRecord = {
    version: 1,
    revision: crypto.randomUUID(),
    baseSha: existing.baseSha,
    updatedAt: new Date().toISOString(),
    content: change.operation === "save" ? change.content : null,
  };

  try {
    await put(BLOB_PATH, JSON.stringify(record), {
      access: "private",
      token: config.token,
      contentType: "application/json",
      addRandomSuffix: false,
      ...(current
        ? { allowOverwrite: true, ifMatch: current.etag }
        : { allowOverwrite: false }),
      abortSignal: AbortSignal.timeout(4_000),
    });
  } catch (error) {
    if (error instanceof BlobPreconditionFailedError) return null;
    if (!current && (await loadDraft(config.token))) return null;
    throw error;
  }
  return snapshot(record, config.baseSha);
}
