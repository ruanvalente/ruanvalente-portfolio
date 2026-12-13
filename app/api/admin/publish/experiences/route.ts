import { adminAuthForHost, hasAdminSession } from "@/lib/admin/auth";
import { adminHeaders } from "@/lib/admin/config";
import {
  reviewedVersion,
  type ReviewedVersion,
} from "@/lib/admin/draft/publication";
import { draftConfig, readDraft, readDraftJson } from "@/lib/admin/draft/store";
import {
  createExperiencePull,
  PublicationConflict,
  reviewedContent,
} from "@/lib/admin/publish/content-pr";
import {
  publisherConfig,
  withEditorialGitHub,
} from "@/lib/admin/publish/github";

import { rememberPublication } from "@/lib/admin/publish/status/history";

function reply(status: string, code: number) {
  return Response.json({ status }, { status: code, headers: adminHeaders() });
}

function parseConfirmation(input: unknown): ReviewedVersion | null {
  if (!input || typeof input !== "object") return null;
  const { baseSha, revision, confirmed } = input as Record<string, unknown>;
  if (Object.keys(input).length !== 3 || confirmed !== true) return null;
  if (typeof baseSha !== "string" || !/^[a-f0-9]{40}$/.test(baseSha))
    return null;
  if (typeof revision !== "string" || !/^[a-f0-9-]{36}$/.test(revision))
    return null;
  return { baseSha, revision };
}

async function readConfirmation(request: Request) {
  const type = request.headers.get("content-type")?.split(";")[0].trim();
  if (type !== "application/json") return null;
  try {
    return parseConfirmation(await readDraftJson(request.body, 512));
  } catch {
    return null;
  }
}

type Store = NonNullable<ReturnType<typeof draftConfig>>;

async function readReviewed(config: Store, version: ReviewedVersion) {
  if (config.baseSha !== version.baseSha) {
    throw new PublicationConflict("base-changed");
  }
  const snapshot = await readDraft(config);
  const current = reviewedVersion(snapshot);
  if (
    current?.revision !== version.revision ||
    current.baseSha !== version.baseSha
  ) {
    throw new PublicationConflict("revision-changed");
  }
  return snapshot.content;
}

export async function POST(request: Request) {
  try {
    const admin = adminAuthForHost(request.headers);
    if (!admin) return reply("not-found", 404);
    if (request.headers.get("origin") !== admin.origin) {
      return reply("origin-denied", 403);
    }
    if (!(await hasAdminSession(admin))) return reply("unauthorized", 401);

    const config = draftConfig();
    const publisher = publisherConfig();
    if (!config || !publisher) return reply("unavailable", 503);
    const version = await readConfirmation(request);
    if (!version) return reply("invalid", 400);

    const content = await reviewedContent(await readReviewed(config, version));
    if (content.status !== "ready") return reply(content.status, 422);

    const confirmSnapshot = async () => {
      await readReviewed(config, version);
    };

    const result = await withEditorialGitHub(publisher, (github) =>
      createExperiencePull(github, version, content.file, confirmSnapshot)
    );
    const recorded = await rememberPublication(
      config.token,
      version,
      result
    ).then(
      () => true,
      () => false
    );
    return Response.json(
      recorded ? result : { ...result, historyPending: true },
      { headers: adminHeaders() }
    );
  } catch (error) {
    if (error instanceof PublicationConflict) return reply(error.reason, 409);
    return reply("unavailable", 503);
  }
}
