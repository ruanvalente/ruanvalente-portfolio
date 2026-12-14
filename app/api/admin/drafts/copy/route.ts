import { adminHeaders } from "@/lib/admin/config";
import {
  authorizeEditorialJsonWrite,
  editorialJsonReply,
} from "@/lib/admin/draft/json-request";
import { draftConfig, readDraftJson } from "@/lib/admin/draft/store";
import { COPY_DRAFT_MAX_BYTES } from "@/lib/admin/copy/contract";
import { parseCopyWrite, saveCopyDraft } from "@/lib/admin/copy/drafts";
import { CopyContentError } from "@/lib/copy-content";

export async function PUT(request: Request) {
  try {
    const denied = await authorizeEditorialJsonWrite(request);
    if (denied) return denied;
    const config = draftConfig();
    if (!config) return editorialJsonReply("unavailable", 503);
    const input = await readDraftJson(request.body, COPY_DRAFT_MAX_BYTES).catch(
      () => null
    );
    const snapshot = await saveCopyDraft(config, parseCopyWrite(input));
    return snapshot
      ? Response.json(snapshot, { headers: adminHeaders() })
      : editorialJsonReply("conflict", 409);
  } catch (error) {
    if (error instanceof CopyContentError)
      return editorialJsonReply("invalid", 400, error.message);
    return editorialJsonReply("unavailable", 503);
  }
}
