import "server-only";

import { adminAuthForHost, hasAdminSession } from "@/lib/admin/auth";
import { adminHeaders } from "@/lib/admin/config";

export function editorialJsonReply(
  status: string,
  code: number,
  message?: string
) {
  return Response.json(
    { status, message },
    { status: code, headers: adminHeaders() }
  );
}

export async function authorizeEditorialJsonWrite(request: Request) {
  const admin = adminAuthForHost(request.headers);
  if (!admin) return editorialJsonReply("not-found", 404);
  if (request.headers.get("origin") !== admin.origin)
    return editorialJsonReply("origin-denied", 403);
  if (!(await hasAdminSession(admin)))
    return editorialJsonReply("unauthorized", 401);
  if (
    request.headers.get("content-type")?.split(";")[0].trim() !==
    "application/json"
  )
    return editorialJsonReply("invalid", 415);
  return null;
}
