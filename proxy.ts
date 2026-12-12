import { NextResponse, type NextRequest } from "next/server";

import { ADMIN_LAYOUT_HEADER, ADMIN_PATH } from "@/lib/admin/config";
import { getLanguage, LANGUAGE_HEADER } from "@/lib/locale";

export function proxy(request: NextRequest) {
  const headers = new Headers(request.headers);
  const { pathname } = request.nextUrl;
  const isAdmin =
    pathname === ADMIN_PATH || pathname.startsWith(`${ADMIN_PATH}/`);
  headers.delete(ADMIN_LAYOUT_HEADER);
  if (isAdmin) headers.set(ADMIN_LAYOUT_HEADER, "1");
  headers.set(LANGUAGE_HEADER, isAdmin ? "pt-BR" : getLanguage(pathname));
  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: ["/", "/pt-br", "/admin/:path*"],
};
