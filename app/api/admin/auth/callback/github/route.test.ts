// @vitest-environment node
import type { NextRequest } from "next/server";
import { expect, it, vi } from "vitest";

import { GET } from "./route";

const stubs = vi.hoisted(() => ({
  adminAuthForHost: vi.fn(),
  get: vi.fn(),
}));
vi.mock("@/lib/admin/auth", () => ({
  adminAuthForHost: stubs.adminAuthForHost,
}));

it("does not start an OAuth exchange outside the configured deployment", async () => {
  const request = new Request(
    "https://preview.example/api/admin/auth/callback/github"
  ) as NextRequest;
  stubs.adminAuthForHost.mockReturnValueOnce(null);
  const response = await GET(request);
  expect(response.status).toBe(404);
  expect(response.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
  expect(stubs.get).not.toHaveBeenCalled();
});

it("adds no-store and no-referrer to OAuth callbacks without dropping cookies", async () => {
  const request = new Request(
    "https://portfolio.example/api/admin/auth/callback/github"
  ) as NextRequest;
  stubs.adminAuthForHost.mockReturnValueOnce({
    instance: { handlers: { GET: stubs.get } },
  });
  const upstream = new Headers({ Location: "https://portfolio.example/admin" });
  upstream.append("Set-Cookie", "state=; Max-Age=0");
  upstream.append("Set-Cookie", "session=fixture; HttpOnly");
  stubs.get.mockResolvedValueOnce(
    new Response(null, { status: 302, headers: upstream })
  );
  const response = await GET(request);
  expect(stubs.get).toHaveBeenCalledWith(request);
  expect(response.status).toBe(302);
  expect(response.headers.get("Location")).toBe(
    "https://portfolio.example/admin"
  );
  expect(response.headers.getSetCookie()).toEqual([
    "state=; Max-Age=0",
    "session=fixture; HttpOnly",
  ]);
  expect(response.headers.get("Cache-Control")).toBe("private, no-store");
  expect(response.headers.get("Referrer-Policy")).toBe("no-referrer");
});
