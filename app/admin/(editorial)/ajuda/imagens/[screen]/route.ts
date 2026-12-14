import { readAdminAccess } from "@/lib/admin/access";
import { adminHeaders } from "@/lib/admin/config";

import type { GuideStepId } from "../../../../help/guide-steps";
import screenshots from "../../../../help/screenshots.json";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ screen: string }> }
) {
  const headers = adminHeaders();
  const { screen } = await params;
  if (
    (await readAdminAccess()) !== "owner" ||
    !Object.hasOwn(screenshots, screen)
  ) {
    return new Response(null, { status: 404, headers });
  }

  const { webp } = screenshots[screen as GuideStepId];
  return new Response(new Uint8Array(Buffer.from(webp, "base64")), {
    headers: {
      ...headers,
      "Content-Type": "image/webp",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
