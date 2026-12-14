import { adminHeaders } from "@/lib/admin/config";
import {
  authorizeEditorialJsonWrite,
  editorialJsonReply,
} from "@/lib/admin/draft/json-request";
import { draftConfig, readDraftJson } from "@/lib/admin/draft/store";
import { PROJECT_DRAFT_MAX_BYTES } from "@/lib/admin/projects/contract";
import {
  parseProjectWrite,
  saveProjectDraft,
} from "@/lib/admin/projects/drafts";
import { ProjectCatalogError } from "@/lib/project-catalog";

export async function PUT(request: Request) {
  try {
    const denied = await authorizeEditorialJsonWrite(request);
    if (denied) return denied;
    const config = draftConfig();
    if (!config) return editorialJsonReply("unavailable", 503);
    const input = await readDraftJson(
      request.body,
      PROJECT_DRAFT_MAX_BYTES
    ).catch(() => null);
    const snapshot = await saveProjectDraft(config, parseProjectWrite(input));
    return snapshot
      ? Response.json(snapshot, { headers: adminHeaders() })
      : editorialJsonReply("conflict", 409);
  } catch (error) {
    if (error instanceof ProjectCatalogError)
      return editorialJsonReply("invalid", 400, error.message);
    return editorialJsonReply("unavailable", 503);
  }
}
