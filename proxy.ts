import { NextResponse, type NextRequest } from "next/server";

import { getLanguage, LANGUAGE_HEADER } from "@/lib/locale";

export function proxy(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.set(LANGUAGE_HEADER, getLanguage(request.nextUrl.pathname));
  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: ["/", "/pt-br"],
};
