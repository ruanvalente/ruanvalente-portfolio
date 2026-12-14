import "server-only";

import { BlobPreconditionFailedError, get, put } from "@vercel/blob";

import { readDraftJson, type draftConfig } from "@/lib/admin/draft/store";

import { RESUME_MAX_BYTES, resumeVersion, type ResumeLocale } from "./contract";

type ResumeStore = NonNullable<ReturnType<typeof draftConfig>>;
const maxBase64 = Math.ceil(RESUME_MAX_BYTES / 3) * 4;
const timeout = () => AbortSignal.timeout(8_000);
const pathFor = (locale: ResumeLocale) =>
  `portfolio-admin/v1/drafts/resume-${locale}.json`;

async function load({ token }: ResumeStore, locale: ResumeLocale) {
  const result = await get(pathFor(locale), {
    token,
    access: "private",
    useCache: false,
    abortSignal: timeout(),
  });
  if (!result) return null;
  if (result.statusCode !== 200 || !result.blob.etag)
    throw new Error("Resume store unavailable");

  const input = (await readDraftJson(result.stream, maxBase64 + 512)) as {
    base64?: unknown;
    baseSha?: unknown;
    revision?: unknown;
  } | null;
  const version = resumeVersion(input?.baseSha, input?.revision);
  const base64 = input?.base64;
  const validBytes =
    typeof base64 === "string" &&
    base64.length <= maxBase64 &&
    base64.length > 0 &&
    base64.length % 4 === 0 &&
    /^[A-Za-z0-9+/]+={0,2}$/.test(base64);
  if (!version?.revision || (!validBytes && base64 !== null))
    throw new Error("Invalid saved resume");

  return {
    etag: result.blob.etag,
    version: { baseSha: version.baseSha, revision: version.revision },
    base64: base64 as string | null,
  };
}

export async function readResumeSnapshot(
  store: ResumeStore,
  locale: ResumeLocale
) {
  const current = await load(store, locale);
  return {
    locale,
    baseSha: current?.base64 ? current.version.baseSha : store.baseSha,
    revision: current?.version.revision ?? null,
    size: current?.base64 ? Buffer.byteLength(current.base64, "base64") : null,
  };
}

export async function readResumeRevision(
  store: ResumeStore,
  locale: ResumeLocale,
  revision: string
) {
  const current = await load(store, locale);
  if (current?.version.revision !== revision || !current.base64) return null;
  return { ...current.version, base64: current.base64 };
}

export async function writeResumeDraft(
  store: ResumeStore,
  locale: ResumeLocale,
  expected: { baseSha: string; revision: string | null },
  bytes: Buffer | null
) {
  const saved = await load(store, locale);
  if (
    expected.baseSha !== store.baseSha ||
    (saved?.version.revision ?? null) !== expected.revision
  )
    return null;

  const version = { revision: crypto.randomUUID(), baseSha: store.baseSha };
  const data = JSON.stringify({
    ...version,
    base64: bytes?.toString("base64") ?? null,
  });
  try {
    await put(pathFor(locale), data, {
      token: store.token,
      access: "private",
      contentType: "application/json",
      addRandomSuffix: false,
      ...(saved
        ? { allowOverwrite: true, ifMatch: saved.etag }
        : { allowOverwrite: false }),
      abortSignal: timeout(),
    });
  } catch (error) {
    if (
      error instanceof BlobPreconditionFailedError ||
      (!saved && (await load(store, locale)))
    )
      return null;
    throw error;
  }
  return { locale, ...version, size: bytes?.length ?? null };
}
