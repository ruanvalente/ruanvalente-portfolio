// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PUT } from "@/app/api/admin/drafts/technologies/route";
import { POST } from "@/app/api/admin/publish/technologies/route";
import { readPublishedTechnologies } from "@/lib/published-technologies";
import { PublicationConflict } from "@/lib/admin/publish/content-pr";

const origin = "https://portfolio.invalid";
const baseSha = "a".repeat(40);
const revision = "35e5844d-5552-49d5-b8ea-0080e4c5ff9b";
const mock = vi.hoisted(() => ({
  owner: vi.fn(),
  host: vi.fn(),
  save: vi.fn(),
  confirm: vi.fn(),
  create: vi.fn(),
  draft: vi.fn(),
  publisher: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/admin/auth", () => ({
  adminAuthForHost: mock.host,
  hasAdminSession: mock.owner,
}));
vi.mock("@/lib/admin/draft/store", async (original) => ({
  ...(await original<typeof import("@/lib/admin/draft/store")>()),
  draftConfig: mock.draft,
}));
vi.mock("@/lib/admin/technologies/drafts", async (original) => ({
  ...(await original<typeof import("@/lib/admin/technologies/drafts")>()),
  saveTechnologyDraft: mock.save,
}));
vi.mock("@/lib/admin/technologies/publication", async (original) => ({
  ...(await original<typeof import("@/lib/admin/technologies/publication")>()),
  confirmTechnologyVersion: mock.confirm,
}));
vi.mock("@/lib/admin/publish/content-pr", async (original) => ({
  ...(await original<typeof import("@/lib/admin/publish/content-pr")>()),
  createTechnologyPull: mock.create,
}));
vi.mock("@/lib/admin/publish/github", () => ({
  publisherConfig: mock.publisher,
  withEditorialGitHub: (
    _publisher: unknown,
    run: (source: object) => unknown
  ) => run({}),
  EDITORIAL_OWNER: "ruanvalente",
  EDITORIAL_REPO: "ruanvalente/ruanvalente-portfolio",
}));

function request(
  body: unknown,
  method = "PUT",
  from = origin,
  type = "application/json"
) {
  return new Request(`${origin}/api/admin/technologies`, {
    method,
    headers: { origin: from, "content-type": type },
    body: JSON.stringify(body),
  });
}

function draft() {
  return {
    baseSha,
    revision,
    catalog: structuredClone(readPublishedTechnologies()),
  };
}

describe("technology editorial routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mock.host.mockReturnValue({ origin });
    mock.owner.mockResolvedValue(true);
    mock.draft.mockReturnValue({ token: "local-fixture", baseSha });
    mock.publisher.mockReturnValue({});
    mock.save.mockResolvedValue(draft());
    mock.confirm.mockResolvedValue(draft());
    mock.create.mockResolvedValue({
      status: "opened",
      number: 20,
      draft: true,
    });
  });

  it("checks owner, origin, content type and a bounded body before saving", async () => {
    mock.host.mockReturnValueOnce(null);
    expect((await PUT(request(draft()))).status).toBe(404);
    mock.owner.mockResolvedValueOnce(false);
    expect((await PUT(request(draft()))).status).toBe(401);
    expect(
      (await PUT(request(draft(), "PUT", "https://elsewhere.invalid"))).status
    ).toBe(403);
    expect(
      (await PUT(request(draft(), "PUT", origin, "text/plain"))).status
    ).toBe(415);
    expect(
      (await PUT(request({ ...draft(), excess: "x".repeat(100_000) }))).status
    ).toBe(400);
    expect(mock.save).not.toHaveBeenCalled();
  });

  it("saves privately and reports concurrent edits", async () => {
    const saved = await PUT(request(draft()));
    expect(saved.status).toBe(200);
    expect(saved.headers.get("cache-control")).toBe("private, no-store");
    mock.save.mockResolvedValueOnce(null);
    expect((await PUT(request(draft()))).status).toBe(409);
  });

  it("requires an explicit confirmation and exact revision", async () => {
    expect((await POST(request({ baseSha, revision }, "POST"))).status).toBe(
      400
    );
    expect(
      (await POST(request({ baseSha, revision, confirmed: true }, "POST")))
        .status
    ).toBe(422);
    mock.confirm.mockRejectedValueOnce(
      new PublicationConflict("revision-changed")
    );
    expect(
      await (
        await POST(request({ baseSha, revision, confirmed: true }, "POST"))
      ).json()
    ).toMatchObject({ status: "revision-changed" });
    expect(mock.create).not.toHaveBeenCalled();
  });

  it("publishes only a changed confirmed snapshot", async () => {
    const changed = draft();
    changed.catalog.items[0].name = "Nome de QA alterado";
    mock.confirm.mockResolvedValue(changed);
    const response = await POST(
      request({ baseSha, revision, confirmed: true }, "POST")
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(mock.create).toHaveBeenCalledWith(
      {},
      { baseSha, revision },
      changed.catalog,
      expect.any(Function)
    );
  });
});
