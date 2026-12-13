// @vitest-environment node
import { beforeEach, expect, it, vi } from "vitest";
import { DRAFT_BASE_HEADER } from "@/lib/admin/draft/contract";
import { GET, PUT } from "./route";

const stubs = vi.hoisted(() => ({
  admin: vi.fn(),
  allowed: vi.fn(),
  config: vi.fn(),
  read: vi.fn(),
  write: vi.fn(),
  parse: vi.fn(),
  json: vi.fn(),
}));

vi.mock("@/lib/admin/auth", () => ({
  adminAuthForHost: stubs.admin,
  hasAdminSession: stubs.allowed,
}));
vi.mock("@/lib/admin/draft/store", () => ({
  draftConfig: stubs.config,
  readDraft: stubs.read,
  writeDraft: stubs.write,
  parseDraftWrite: stubs.parse,
  readDraftJson: stubs.json,
}));

const baseSha = "a".repeat(40);
const origin = "https://example.invalid";
const url = origin + "/api/admin/drafts/experiences";
const get = () => GET(new Request(url));
const put = (
  headers: HeadersInit = { Origin: origin, "Content-Type": "application/json" }
) => PUT(new Request(url, { method: "PUT", headers, body: "{}" }));

beforeEach(() => {
  vi.resetAllMocks();
  stubs.admin.mockReturnValue({ origin });
  stubs.allowed.mockResolvedValue(true);
  stubs.config.mockReturnValue({ token: "not exposed", baseSha });
});

it("returns 404 without auth configuration and does not touch storage", async () => {
  stubs.admin.mockReturnValue(null);
  expect((await get()).status).toBe(404);
  expect((await put()).status).toBe(404);
  expect(stubs.config).not.toHaveBeenCalled();
});

it("requires authorization and same origin before reading or writing", async () => {
  expect((await put({})).status).toBe(403);
  stubs.allowed.mockResolvedValue(false);
  const denied = await get();
  expect(denied.status).toBe(401);
  expect(denied.headers.get(DRAFT_BASE_HEADER)).toBeNull();
  expect((await put()).status).toBe(401);
  expect(stubs.read).not.toHaveBeenCalled();
  expect(stubs.write).not.toHaveBeenCalled();
});

it("validates only JSON from an authenticated owner", async () => {
  expect((await put({ Origin: origin })).status).toBe(415);
  stubs.parse.mockImplementation(() => {
    throw new Error("invalid");
  });
  const r = await put();
  expect(r.status).toBe(400);
  expect(await r.json()).toEqual({ error: "invalid_draft" });
  expect(stubs.write).not.toHaveBeenCalled();
});

it("does not disclose storage configuration on success or errors", async () => {
  stubs.read.mockResolvedValueOnce({ revision: null, content: {} });
  const r = await get();
  expect(r.status).toBe(200);
  expect(r.headers.get("Cache-Control")).toBe("private, no-store");
  expect(r.headers.get(DRAFT_BASE_HEADER)).toBe(baseSha);
  expect(await r.json()).toEqual({ revision: null, content: {} });
  stubs.config.mockReturnValueOnce(null).mockReturnValueOnce(null);
  expect((await get()).status).toBe(503);
  expect((await put()).status).toBe(503);
  stubs.read.mockRejectedValueOnce(new Error("private-url"));
  const failed = await get();
  expect(failed.status).toBe(503);
  expect(await failed.json()).toEqual({ error: "unavailable" });
});

it("returns 409 on stale versions and success only after storage accepts the write", async () => {
  stubs.write
    .mockResolvedValueOnce(null)
    .mockResolvedValueOnce({ revision: "new" })
    .mockRejectedValueOnce(new Error("token"));
  expect((await put()).status).toBe(409);
  const saved = await put();
  expect(saved.status).toBe(200);
  expect(await saved.json()).toEqual({ revision: "new" });
  expect((await put()).status).toBe(503);
});
