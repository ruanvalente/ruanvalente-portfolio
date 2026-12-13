import "server-only";

import { get, list, put } from "@vercel/blob";

import { ADMIN_GITHUB_ID } from "@/lib/admin/config";
import type { ReviewedVersion } from "@/lib/admin/draft/publication";
import { readDraftJson } from "@/lib/admin/draft/store";

import { isGitHubNumber, isGitSha } from "../review-contract";

const prefix = "portfolio-admin/v1/publications/";
const name = (number: number) => `${prefix}${number}.json`;
const timeout = () => AbortSignal.timeout(4_000);

export type PublicationRecord = ReviewedVersion & {
  schema: 1;
  number: number;
  author: typeof ADMIN_GITHUB_ID;
  openedHeadSha: string;
  recordedAt: string;
};

function recordFields(input: unknown): Record<string, unknown> {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new Error("Invalid publication record");
  }
  return input as Record<string, unknown>;
}

function recordString(value: unknown, valid: (text: string) => boolean) {
  if (typeof value !== "string" || !valid(value)) {
    throw new Error("Invalid publication record");
  }
  return value;
}

function parseRecord(input: unknown, number: number): PublicationRecord {
  const entry = recordFields(input);
  if (
    entry.schema !== 1 ||
    entry.number !== number ||
    entry.author !== ADMIN_GITHUB_ID
  ) {
    throw new Error("Invalid publication record");
  }

  return {
    schema: 1,
    number,
    author: ADMIN_GITHUB_ID,
    revision: recordString(entry.revision, (value) =>
      /^[a-f0-9-]{36}$/.test(value)
    ),
    baseSha: recordString(entry.baseSha, isGitSha),
    openedHeadSha: recordString(entry.openedHeadSha, isGitSha),
    recordedAt: recordString(entry.recordedAt, (value) =>
      Number.isFinite(Date.parse(value))
    ),
  };
}

export async function readPublicationRecord(token: string, number: number) {
  if (!isGitHubNumber(number)) return null;
  const result = await get(name(number), {
    token,
    access: "private",
    useCache: false,
    abortSignal: timeout(),
  });
  if (!result) return null;
  if (result.statusCode !== 200)
    throw new Error("Publication history unavailable");
  return parseRecord(await readDraftJson(result.stream, 2_048), number);
}

export async function rememberPublication(
  token: string,
  version: ReviewedVersion,
  pull: { number: number; headSha: string }
) {
  const record = parseRecord(
    {
      schema: 1,
      number: pull.number,
      openedHeadSha: pull.headSha,
      author: ADMIN_GITHUB_ID,
      recordedAt: new Date().toISOString(),
      ...version,
    },
    pull.number
  );
  try {
    await put(name(record.number), JSON.stringify(record), {
      token,
      access: "private",
      contentType: "application/json",
      addRandomSuffix: false,
      allowOverwrite: false,
      abortSignal: timeout(),
    });
  } catch {
    const old = await readPublicationRecord(token, record.number);
    if (
      old?.revision !== record.revision ||
      old.baseSha !== record.baseSha ||
      old.openedHeadSha !== record.openedHeadSha
    ) {
      throw new Error("Publication was not recorded");
    }
  }
}

export async function listPublicationRecords(token: string, cursor?: string) {
  const page = await list({
    token,
    prefix,
    limit: 20,
    cursor,
    abortSignal: timeout(),
  });
  const numbers = page.blobs.flatMap(({ pathname }) => {
    const match = pathname.slice(prefix.length).match(/^(\d+)\.json$/);
    if (!pathname.startsWith(prefix) || !match) return [];
    const number = Number(match[1]);
    return isGitHubNumber(number) ? [number] : [];
  });
  const records = await Promise.all(
    numbers.map((number) => readPublicationRecord(token, number))
  );
  return {
    records: records
      .flatMap((record) => (record ? [record] : []))
      .sort((a, b) => b.number - a.number),
    next: page.hasMore ? page.cursor : undefined,
  };
}
