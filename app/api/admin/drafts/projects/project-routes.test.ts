// @vitest-environment node
import { beforeEach, expect, it, vi } from "vitest";

import { ProjectCatalogError } from "@/lib/project-catalog";
import { projectCatalogFixture } from "@/test/fixtures/project-catalog";
import { POST } from "../../publish/projects/route";
import { PUT } from "./route";

const {
  authorize,
  store,
  readBody,
  parse,
  save,
  confirm,
  changed,
  publish,
  create,
  Conflict,
} = vi.hoisted(() => ({
  authorize: vi.fn(),
  store: vi.fn(),
  readBody: vi.fn(),
  parse: vi.fn(),
  save: vi.fn(),
  confirm: vi.fn(),
  changed: vi.fn(),
  publish: vi.fn(),
  create: vi.fn(),
  Conflict: class extends Error {
    constructor(readonly reason: string) {
      super(reason);
    }
  },
}));

vi.mock("@/lib/admin/draft/json-request", () => ({
  authorizeEditorialJsonWrite: authorize,
  editorialJsonReply: (status: string, code: number, message?: string) =>
    Response.json({ status, message }, { status: code }),
}));
vi.mock("@/lib/admin/draft/store", () => ({
  draftConfig: store,
  readDraftJson: readBody,
}));
vi.mock("@/lib/admin/projects/drafts", () => ({
  parseProjectWrite: parse,
  saveProjectDraft: save,
}));
vi.mock("@/lib/admin/projects/publication", () => ({
  confirmProjectVersion: confirm,
  projectsChanged: changed,
}));
vi.mock("@/lib/admin/publish/content-pr", () => ({
  createProjectPull: create,
  PublicationConflict: Conflict,
}));
vi.mock("@/lib/admin/publish/github", () => ({
  publisherConfig: publish,
  withEditorialGitHub: (_config: unknown, fn: (client: unknown) => unknown) =>
    fn({}),
}));

const baseSha = "a".repeat(40);
const revision = "35e5844d-5552-49d5-b8ea-0080e4c5ff9b";
const request = (method: "POST" | "PUT") =>
  new Request("https://example.com/api/projects", { method, body: "{}" });

beforeEach(() => {
  vi.resetAllMocks();
  authorize.mockResolvedValue(null);
  store.mockReturnValue({ baseSha, token: "test-only" });
  readBody.mockResolvedValue({ baseSha, revision, confirmed: true });
  save.mockResolvedValue({
    baseSha,
    revision,
    catalog: projectCatalogFixture(),
  });
  confirm.mockResolvedValue({
    baseSha,
    revision,
    catalog: projectCatalogFixture(),
  });
  changed.mockReturnValue(true);
  publish.mockReturnValue({});
  create.mockImplementation(async (_git, _approved, _catalog, recheck) => {
    await recheck();
    return { status: "opened", draft: true, number: 82 };
  });
});

it("rejects unauthorized writes before reading configuration or content", async () => {
  authorize.mockImplementation(() => Response.json({}, { status: 403 }));
  expect((await PUT(request("PUT"))).status).toBe(403);
  expect((await POST(request("POST"))).status).toBe(403);
  expect(store).not.toHaveBeenCalled();
  expect(readBody).not.toHaveBeenCalled();
});

it("writes private responses and reports invalid, concurrent or unavailable drafts", async () => {
  const saved = await PUT(request("PUT"));
  expect(saved.status).toBe(200);
  expect(saved.headers.get("cache-control")).toBe("private, no-store");
  save.mockResolvedValueOnce(null);
  expect((await PUT(request("PUT"))).status).toBe(409);
  parse.mockImplementationOnce(() => {
    throw new ProjectCatalogError("Link inválido");
  });
  expect((await PUT(request("PUT"))).status).toBe(400);
  save.mockRejectedValueOnce(new Error("not available"));
  expect((await PUT(request("PUT"))).status).toBe(503);
  store.mockReturnValueOnce(null);
  expect((await PUT(request("PUT"))).status).toBe(503);
});

it("creates a draft PR only for a confirmed changed revision and rechecks it", async () => {
  readBody.mockResolvedValueOnce({ baseSha, revision, confirmed: false });
  expect((await POST(request("POST"))).status).toBe(400);
  changed.mockReturnValueOnce(false);
  expect((await POST(request("POST"))).status).toBe(422);
  confirm.mockRejectedValueOnce(new Conflict("revision-changed"));
  expect((await POST(request("POST"))).status).toBe(409);
  confirm.mockRejectedValueOnce(new ProjectCatalogError("incomplete"));
  expect((await POST(request("POST"))).status).toBe(422);
  expect(create).not.toHaveBeenCalled();

  const opened = await POST(request("POST"));
  expect(await opened.json()).toMatchObject({ number: 82, draft: true });
  expect(confirm).toHaveBeenLastCalledWith(expect.anything(), {
    baseSha,
    revision,
  });
  expect(confirm).toHaveBeenCalledTimes(5);
  publish.mockReturnValueOnce(null);
  expect((await POST(request("POST"))).status).toBe(503);
  create.mockRejectedValueOnce(new Error("offline"));
  expect((await POST(request("POST"))).status).toBe(503);
});
