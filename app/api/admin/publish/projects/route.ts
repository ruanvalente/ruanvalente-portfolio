import { adminHeaders } from "@/lib/admin/config";
import {
  authorizeEditorialJsonWrite,
  editorialJsonReply,
} from "@/lib/admin/draft/json-request";
import { draftConfig, readDraftJson } from "@/lib/admin/draft/store";
import { parseProjectVersion } from "@/lib/admin/projects/contract";
import {
  confirmProjectVersion,
  projectsChanged,
} from "@/lib/admin/projects/publication";
import {
  createProjectPull,
  PublicationConflict,
} from "@/lib/admin/publish/content-pr";
import {
  publisherConfig,
  withEditorialGitHub,
} from "@/lib/admin/publish/github";
import { ProjectCatalogError } from "@/lib/project-catalog";

async function readConfirmation(request: Request) {
  const input = await readDraftJson(request.body, 512).catch(() => null);
  const version = parseProjectVersion(input);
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
    const snapshot = await confirmProjectVersion(store, version);
    if (!projectsChanged(snapshot))
      return editorialJsonReply("no-changes", 422);
    const result = await withEditorialGitHub(publisher, (github) =>
      createProjectPull(github, version, snapshot.catalog, async () => {
        await confirmProjectVersion(store, version);
      })
    );
    return Response.json(result, { headers: adminHeaders() });
  } catch (error) {
    if (error instanceof PublicationConflict)
      return editorialJsonReply(error.reason, 409);
    if (error instanceof ProjectCatalogError)
      return editorialJsonReply("invalid", 422, error.message);
    return editorialJsonReply("unavailable", 503);
  }
}
