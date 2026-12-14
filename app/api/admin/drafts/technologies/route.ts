import { adminHeaders } from "@/lib/admin/config";
import { draftConfig, readDraftJson } from "@/lib/admin/draft/store";
import { TECHNOLOGY_DRAFT_MAX_BYTES } from "@/lib/admin/technologies/contract";
import {
  parseTechnologyWrite,
  saveTechnologyDraft,
} from "@/lib/admin/technologies/drafts";
import {
  authorizeTechnologyWrite,
  technologyReply,
} from "@/lib/admin/technologies/request";
import { TechnologyCatalogError } from "@/lib/technology-catalog";

export async function PUT(request: Request) {
  try {
    const denied = await authorizeTechnologyWrite(request);
    if (denied) return denied;
    const config = draftConfig();
    if (!config) return technologyReply("unavailable", 503);
    const body = await readDraftJson(
      request.body,
      TECHNOLOGY_DRAFT_MAX_BYTES
    ).catch(() => null);
    const snapshot = await saveTechnologyDraft(
      config,
      parseTechnologyWrite(body)
    );
    return snapshot
      ? Response.json(snapshot, { headers: adminHeaders() })
      : technologyReply("conflict", 409);
  } catch (error) {
    if (error instanceof TechnologyCatalogError)
      return technologyReply("invalid", 400, error.message);
    return technologyReply("unavailable", 503);
  }
}
