// @vitest-environment node
import { beforeEach, expect, it, vi } from "vitest";
import { GET } from "./route";

const deps = vi.hoisted(() => ({
  auth: vi.fn(),
  session: vi.fn(),
  config: vi.fn(),
  withGithub: vi.fn(),
  review: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/admin/auth", () => ({
  adminAuthForHost: deps.auth,
  hasAdminSession: deps.session,
}));
vi.mock("@/lib/admin/publish/github", () => ({
  publisherConfig: deps.config,
  withEditorialGitHub: deps.withGithub,
}));
vi.mock("@/lib/admin/publish/codex-review", () => ({
  readCodexReview: deps.review,
}));

const result = { state: "draft", headSha: "a".repeat(40) };
const client = { ready: true };
const publishConfig = { privateKey: "only-a-fixture" };

function read(number = "123") {
  return GET(new Request("https://admin.example.test"), {
    params: Promise.resolve({ number }),
  });
}

beforeEach(() => {
  deps.auth
    .mockReset()
    .mockReturnValue({ origin: "https://admin.example.test" });
  deps.session.mockReset().mockResolvedValue(true);
  deps.config.mockReset().mockReturnValue(publishConfig);
  deps.withGithub
    .mockReset()
    .mockImplementation(async (_config, run) => run(client));
  deps.review.mockReset().mockResolvedValue(result);
});

it("requires an enabled host and owner session before going to GitHub", async () => {
  deps.auth.mockReturnValueOnce(null);
  expect((await read()).status).toBe(404);
  deps.session.mockResolvedValueOnce(false);
  expect((await read()).status).toBe(401);
  expect((await read("12.5")).status).toBe(404);
  deps.config.mockReturnValueOnce(null);
  expect((await read()).status).toBe(503);
  expect(deps.withGithub).not.toHaveBeenCalled();
});

it("requests a read-only token and returns only the verified review without cache", async () => {
  const response = await read();
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("private, no-store");
  expect(await response.json()).toEqual(result);
  expect(deps.withGithub).toHaveBeenCalledWith(
    publishConfig,
    expect.any(Function),
    "review"
  );
  expect(deps.review).toHaveBeenCalledWith(client, 123);
});

it("does not leak GitHub failures or unrecognized PRs", async () => {
  deps.review
    .mockResolvedValueOnce(null)
    .mockRejectedValueOnce(new Error("private fixture"));
  expect((await read()).status).toBe(404);
  const response = await read();
  expect(response.status).toBe(503);
  expect(await response.json()).toEqual({ error: "unavailable" });
});
