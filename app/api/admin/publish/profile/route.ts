import { adminAuthForHost, hasAdminSession } from "@/lib/admin/auth";
import { adminHeaders } from "@/lib/admin/config";
import type { ReviewedVersion } from "@/lib/admin/draft/publication";
import { draftConfig, readDraftJson } from "@/lib/admin/draft/store";
import { parseProfileDraftVersion } from "@/lib/admin/profile/drafts";
import {
  confirmProfileVersion,
  prepareProfilePublication,
} from "@/lib/admin/profile/publication";
import {
  createProfilePull,
  PublicationConflict,
} from "@/lib/admin/publish/content-pr";
import {
  publisherConfig,
  withEditorialGitHub,
} from "@/lib/admin/publish/github";

function reply(status: string, code: number) {
  return Response.json({ status }, { status: code, headers: adminHeaders() });
}

async function readConfirmation(
  request: Request
): Promise<ReviewedVersion | null> {
  if (
    request.headers.get("content-type")?.split(";")[0].trim() !==
    "application/json"
  )
    return null;
  try {
    const input = await readDraftJson(request.body, 512);
    if (!input || typeof input !== "object" || Object.keys(input).length !== 3)
      return null;
    const record = input as Record<string, unknown>;
    const version = parseProfileDraftVersion(record.baseSha, record.revision);
    if (!version?.revision || record.confirmed !== true) return null;
    return { baseSha: version.baseSha, revision: version.revision };
  } catch {
    return null;
  }
}

type Snapshot = Awaited<ReturnType<typeof confirmProfileVersion>>;

function publicationInput(draft: Snapshot) {
  try {
    const change = prepareProfilePublication(draft);
    return change
      ? ({ kind: "ready", change } as const)
      : ({ kind: "no-changes" } as const);
  } catch {
    return { kind: "invalid" } as const;
  }
}

export async function POST(request: Request) {
  try {
    const admin = adminAuthForHost(request.headers);
    if (!admin) return reply("not-found", 404);
    if (request.headers.get("origin") !== admin.origin)
      return reply("origin-denied", 403);
    if (!(await hasAdminSession(admin))) return reply("unauthorized", 401);

    const draft = draftConfig();
    const publisher = publisherConfig();
    if (!draft || !publisher) return reply("unavailable", 503);
    const version = await readConfirmation(request);
    if (!version) return reply("invalid", 400);

    const checked = publicationInput(
      await confirmProfileVersion(draft, version)
    );
    if (checked.kind !== "ready") return reply(checked.kind, 422);
    const confirmCurrent = async () => {
      await confirmProfileVersion(draft, version);
    };
    const result = await withEditorialGitHub(publisher, (github) =>
      createProfilePull(github, version, checked.change, confirmCurrent)
    );
    return Response.json(result, { headers: adminHeaders() });
  } catch (error) {
    if (error instanceof PublicationConflict) return reply(error.reason, 409);
    return reply("unavailable", 503);
  }
}
