import type { NextRequest } from "next/server";

import { adminAuthForHost } from "@/lib/admin/auth";
import { adminHeaders } from "@/lib/admin/config";

export async function GET(request: NextRequest) {
  const admin = adminAuthForHost(request.headers);
  if (!admin)
    return new Response(null, { status: 404, headers: adminHeaders() });

  const response = await admin.instance.handlers.GET(request);
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(adminHeaders())) {
    headers.set(name, value);
  }
  return new Response(response.body, { status: response.status, headers });
}
