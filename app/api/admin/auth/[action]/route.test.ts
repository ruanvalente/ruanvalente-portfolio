// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

import { POST } from "./route";

const stubs = vi.hoisted(() => ({
  adminAuthForHost: vi.fn(),
  hasAdminSession: vi.fn(),
  signIn: vi.fn(),
  signOut: vi.fn(),
}));
vi.mock("@/lib/admin/auth", () => ({
  adminAuthForHost: stubs.adminAuthForHost,
  hasAdminSession: stubs.hasAdminSession,
}));

const origin = "https://portfolio.example";

function post(action: string, from: string | null = origin) {
  return POST(
    new Request(`${origin}/api/admin/auth/${action}`, {
      method: "POST",
      headers: from ? { Origin: from } : undefined,
    }),
    { params: Promise.resolve({ action }) }
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  stubs.adminAuthForHost.mockReturnValue({
    origin,
    instance: { signIn: stubs.signIn, signOut: stubs.signOut },
  });
});

describe("admin authentication routes", () => {
  it("returns 404 when disabled or the endpoint is not exposed", async () => {
    expect((await post("session")).status).toBe(404);
    stubs.adminAuthForHost.mockReturnValue(null);
    expect((await post("login")).status).toBe(404);
    expect(stubs.signIn).not.toHaveBeenCalled();
  });

  it.each(["login", "logout"])(
    "rejects POST %s from other or missing origins",
    async (action) => {
      expect((await post(action, "https://other.example")).status).toBe(403);
      expect((await post(action, null)).status).toBe(403);
      expect(stubs.signIn).not.toHaveBeenCalled();
      expect(stubs.signOut).not.toHaveBeenCalled();
    }
  );

  it("starts login only on the expected GitHub URL", async () => {
    stubs.signIn.mockResolvedValueOnce(
      "https://github.com/login/oauth/authorize?state=test"
    );
    const response = await post("login");
    expect(response.status).toBe(303);
    expect(response.headers.get("Location")).toBe(
      "https://github.com/login/oauth/authorize?state=test"
    );
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(response.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
    expect(await response.text()).toBe("");
    stubs.signIn.mockResolvedValueOnce(
      "https://other.example/login/oauth/authorize"
    );
    expect((await post("login")).headers.get("Location")).toBe(
      `${origin}/admin?error=SignIn`
    );
  });

  it("does not disclose sign-in errors", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    stubs.signIn.mockRejectedValueOnce(new Error("test-secret-value"));
    const response = await post("login");
    expect(response.headers.get("Location")).toBe(
      `${origin}/admin?error=SignIn`
    );
    expect(await response.text()).toBe("");
    expect(log).toHaveBeenCalledWith(
      "[admin-auth] Could not start GitHub sign-in"
    );
    log.mockRestore();
  });

  it("requires an owner session even when logout is called directly", async () => {
    stubs.hasAdminSession
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(true);
    expect((await post("logout")).status).toBe(401);
    expect(stubs.signOut).not.toHaveBeenCalled();
    const response = await post("logout");
    expect(stubs.signOut).toHaveBeenCalledOnce();
    expect(response.status).toBe(303);
    expect(response.headers.get("Location")).toBe(`${origin}/admin`);
  });
});
