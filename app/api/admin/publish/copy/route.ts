import { adminHeaders } from "@/lib/admin/config";
import {
  authorizeEditorialJsonWrite,
  editorialJsonReply,
} from "@/lib/admin/draft/json-request";
import { draftConfig, readDraftJson } from "@/lib/admin/draft/store";
import { parseCopyVersion } from "@/lib/admin/copy/contract";
import { confirmCopyVersion, copyChanged } from "@/lib/admin/copy/publication";
import {
  createCopyPull,
  PublicationConflict,
} from "@/lib/admin/publish/content-pr";
import {
  publisherConfig,
  withEditorialGitHub,
} from "@/lib/admin/publish/github";
import { CopyContentError } from "@/lib/copy-content";

async function readConfirmation(request: Request) {
  const input = await readDraftJson(request.body, 512).catch(() => null);
  const version = parseCopyVersion(input);
  if (
    !version?.revision ||
    (input as { confirmed?: unknown }).confirmed !== true
  )
    return null;
  return { ...version, revision: version.revision };
}

export async function POST(request: Request) {
  try {
    const denied = await authorizeEditorialJsonWrite(request);
    if (denied) return denied;
    const store = draftConfig();
    const publisher = publisherConfig();
    if (!store || !publisher) return editorialJsonReply("unavailable", 503);
    const version = await readConfirmation(request);
    if (!version) return editorialJsonReply("invalid", 400);
    const snapshot = await confirmCopyVersion(store, version);
    if (!copyChanged(snapshot)) return editorialJsonReply("no-changes", 422);
    const result = await withEditorialGitHub(publisher, (github) =>
      createCopyPull(github, version, snapshot.copy, async () => {
        await confirmCopyVersion(store, version);
      })
    );
    return Response.json(result, { headers: adminHeaders() });
  } catch (error) {
    if (error instanceof PublicationConflict)
      return editorialJsonReply(error.reason, 409);
    if (error instanceof CopyContentError)
      return editorialJsonReply("invalid", 422, error.message);
    return editorialJsonReply("unavailable", 503);
  }
}
