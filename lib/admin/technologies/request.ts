import "server-only";

import { adminAuthForHost, hasAdminSession } from "@/lib/admin/auth";
import { adminHeaders } from "@/lib/admin/config";

export function technologyReply(
  status: string,
  code: number,
  message?: string
) {
  return Response.json(
    { status, message },
    { status: code, headers: adminHeaders() }
  );
}

export async function authorizeTechnologyWrite(request: Request) {
  const admin = adminAuthForHost(request.headers);
  if (!admin) return technologyReply("not-found", 404);
  if (request.headers.get("origin") !== admin.origin)
    return technologyReply("origin-denied", 403);
  if (!(await hasAdminSession(admin)))
    return technologyReply("unauthorized", 401);
  if (
    request.headers.get("content-type")?.split(";")[0].trim() !==
    "application/json"
  )
    return technologyReply("invalid", 415);
  return null;
}
