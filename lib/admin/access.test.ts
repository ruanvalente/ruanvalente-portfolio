// @vitest-environment node
import { afterEach, expect, it, vi } from "vitest";

import { readAdminAccess, requireAdminOwner } from "./access";

const stubs = vi.hoisted(() => ({ authForHost: vi.fn(), hasSession: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/navigation", () => ({
  notFound() {
    throw new Error("Not Found");
  },
  redirect(path: string) {
    throw new Error(`Redirect: ${path}`);
  },
}));
vi.mock("./auth", () => ({
  adminAuthForHost: stubs.authForHost,
  hasAdminSession: stubs.hasSession,
}));

afterEach(() => vi.resetAllMocks());

it("fails closed when the deployment is not configured", async () => {
  stubs.authForHost.mockReturnValue(null);
  await expect(requireAdminOwner()).rejects.toThrow("Not Found");
  expect(stubs.hasSession).not.toHaveBeenCalled();
});

it("redirects an unauthenticated visitor to the admin entry", async () => {
  stubs.authForHost.mockReturnValue({});
  stubs.hasSession.mockResolvedValue(false);
  await expect(requireAdminOwner()).rejects.toThrow("Redirect: /admin");
});

it("allows the owner to reach a protected screen", async () => {
  stubs.authForHost.mockReturnValue({});
  stubs.hasSession.mockResolvedValue(true);
  await expect(readAdminAccess()).resolves.toBe("owner");
  await expect(requireAdminOwner()).resolves.toBeUndefined();
});
