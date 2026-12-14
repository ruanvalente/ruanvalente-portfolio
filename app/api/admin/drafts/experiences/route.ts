import { TechnologyCatalogError } from "@/lib/technology-catalog";
import { adminAuthForHost, hasAdminSession } from "@/lib/admin/auth";
import { adminHeaders } from "@/lib/admin/config";
import { DRAFT_BASE_HEADER } from "@/lib/admin/draft/contract";
import {
  draftConfig,
  parseDraftWrite,
  readDraft,
  readDraftJson,
  writeDraft,
} from "@/lib/admin/draft/store";

function errorResponse(error: string, status: number) {
  return Response.json({ error }, { status, headers: adminHeaders() });
}

async function authorize(request: Request, write = false) {
  const admin = adminAuthForHost(request.headers);
  if (!admin) return errorResponse("not_found", 404);
  if (write && request.headers.get("origin") !== admin.origin) {
    return errorResponse("origin_denied", 403);
  }
  if (!(await hasAdminSession(admin)))
    return errorResponse("unauthorized", 401);
  return null;
}

export async function GET(request: Request) {
  try {
    const denied = await authorize(request);
    if (denied) return denied;
    const config = draftConfig();
    if (!config) return errorResponse("unavailable", 503);
    return Response.json(await readDraft(config), {
      headers: { ...adminHeaders(), [DRAFT_BASE_HEADER]: config.baseSha },
    });
  } catch {
    return errorResponse("unavailable", 503);
  }
}

export async function PUT(request: Request) {
  try {
    const denied = await authorize(request, true);
    if (denied) return denied;
    const config = draftConfig();
    if (!config) return errorResponse("unavailable", 503);
    if (
      request.headers.get("content-type")?.split(";")[0].trim() !==
      "application/json"
    ) {
      return errorResponse("invalid_draft", 415);
    }
    let draft;
    try {
      draft = parseDraftWrite(await readDraftJson(request.body));
    } catch {
      return errorResponse("invalid_draft", 400);
    }
    const saved = await writeDraft(config, draft);
    return saved
      ? Response.json(saved, { headers: adminHeaders() })
      : errorResponse("conflict", 409);
  } catch (error) {
    if (error instanceof TechnologyCatalogError)
      return errorResponse("invalid_draft", 400);
    return errorResponse("unavailable", 503);
  }
}
