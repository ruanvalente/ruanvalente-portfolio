import "server-only";

import { BlobPreconditionFailedError, get, put } from "@vercel/blob";

import { readDraftJson, type draftConfig } from "@/lib/admin/draft/store";
import { CopyContentError, parseCopyContent } from "@/lib/copy-content";
import { readPublishedCopy } from "@/lib/published-copy";

import {
  COPY_DRAFT_MAX_BYTES,
  parseCopyVersion,
  type CopySnapshot,
} from "./contract";

export type CopyStore = NonNullable<ReturnType<typeof draftConfig>>;
type Write = CopySnapshot & { rebase: boolean };
const pathname = "portfolio-admin/v1/drafts/copy.json";
const timeout = () => AbortSignal.timeout(4_000);

async function load({ token }: CopyStore) {
  const result = await get(pathname, {
    token,
    access: "private",
    useCache: false,
    abortSignal: timeout(),
  });
  if (!result) return null;
  if (result.statusCode !== 200 || !result.blob.etag)
    throw new Error("Copy draft unavailable");
  const input = await readDraftJson(result.stream, COPY_DRAFT_MAX_BYTES);
  const version = parseCopyVersion(input);
  if (!version?.revision) throw new Error("Invalid copy revision");
  const copy = parseCopyContent((input as CopySnapshot).copy);
  return { etag: result.blob.etag, snapshot: { ...version, copy } };
}

function live(baseSha: string): CopySnapshot {
  return { baseSha, revision: null, copy: readPublishedCopy() };
}

export async function readCopyDraft(store: CopyStore) {
  return (await load(store))?.snapshot ?? live(store.baseSha);
}

export function parseCopyWrite(input: unknown): Write {
  const version = parseCopyVersion(input);
  if (!version) throw new CopyContentError("Revisão inválida.");
  const { copy, rebase } = input as { copy: unknown; rebase?: unknown };
  return { ...version, copy: parseCopyContent(copy), rebase: rebase === true };
}

export async function saveCopyDraft(store: CopyStore, change: Write) {
  const stored = await load(store);
  const current = stored?.snapshot ?? live(store.baseSha);
  const stale = current.baseSha !== store.baseSha;
  if (
    current.revision !== change.revision ||
    store.baseSha !== change.baseSha ||
    (stale && !change.rebase)
  )
    return null;

  const snapshot: CopySnapshot = {
    baseSha: store.baseSha,
    revision: crypto.randomUUID(),
    copy: change.copy,
  };
  const body = JSON.stringify(snapshot);
  if (new TextEncoder().encode(body).byteLength > COPY_DRAFT_MAX_BYTES)
    throw new CopyContentError("O rascunho excede o limite de armazenamento.");
  try {
    await put(pathname, body, {
      token: store.token,
      access: "private",
      contentType: "application/json",
      addRandomSuffix: false,
      ...(stored
        ? { allowOverwrite: true, ifMatch: stored.etag }
        : { allowOverwrite: false }),
      abortSignal: timeout(),
    });
  } catch (error) {
    if (
      error instanceof BlobPreconditionFailedError ||
      (!stored && (await load(store)))
    )
      return null;
    throw error;
  }
  return snapshot;
}
