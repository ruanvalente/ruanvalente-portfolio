import { adminHeaders } from "@/lib/admin/config";
import { draftConfig, readDraftJson } from "@/lib/admin/draft/store";
import {
  createTechnologyPull,
  PublicationConflict,
} from "@/lib/admin/publish/content-pr";
import {
  publisherConfig,
  withEditorialGitHub,
} from "@/lib/admin/publish/github";
import { parseTechnologyVersion } from "@/lib/admin/technologies/contract";
import {
  confirmTechnologyVersion,
  technologyChanged,
} from "@/lib/admin/technologies/publication";
import {
  authorizeTechnologyWrite,
  technologyReply,
} from "@/lib/admin/technologies/request";
import { TechnologyCatalogError } from "@/lib/technology-catalog";

async function confirmation(request: Request) {
  const input = await readDraftJson(request.body, 512).catch(() => null);
  const version = parseTechnologyVersion(input);
  if (
    !version?.revision ||
    (input as { confirmed?: unknown }).confirmed !== true
  )
    return null;
  return { ...version, revision: version.revision };
}

export async function POST(request: Request) {
  try {
    const denied = await authorizeTechnologyWrite(request);
    if (denied) return denied;
    const config = draftConfig();
    const publisher = publisherConfig();
    if (!config || !publisher) return technologyReply("unavailable", 503);
    const version = await confirmation(request);
    if (!version) return technologyReply("invalid", 400);
    const snapshot = await confirmTechnologyVersion(config, version);
    if (!technologyChanged(snapshot)) return technologyReply("no-changes", 422);
    const result = await withEditorialGitHub(publisher, (github) =>
      createTechnologyPull(github, version, snapshot.catalog, async () => {
        await confirmTechnologyVersion(config, version);
      })
    );
    return Response.json(result, { headers: adminHeaders() });
  } catch (error) {
    if (error instanceof PublicationConflict)
      return technologyReply(error.reason, 409);
    if (error instanceof TechnologyCatalogError)
      return technologyReply("invalid", 422);
    return technologyReply("unavailable", 503);
  }
}
