// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import source from "@/content/seo.json";
import { PUT } from "./route";
import { POST } from "../../publish/seo/route";
import { ProfilePortraitError } from "@/lib/admin/profile/portrait";
import { PublicationConflict } from "@/lib/admin/publish/content-pr";

vi.mock("server-only", () => ({}));
const m = vi.hoisted(() => ({
  auth: vi.fn(),
  session: vi.fn(),
  config: vi.fn(),
  publisher: vi.fn(),
  form: vi.fn(),
  save: vi.fn(),
  read: vi.fn(),
  review: vi.fn(),
  create: vi.fn(),
}));
vi.mock("@/lib/admin/auth", () => ({
  adminAuthForHost: m.auth,
  hasAdminSession: m.session,
}));
vi.mock("@/lib/admin/draft/store", async (load) => {
  const real = await load<typeof import("@/lib/admin/draft/store")>();
  return { ...real, draftConfig: m.config };
});
vi.mock("@/lib/admin/seo/read-form", () => ({ readSeoForm: m.form }));
vi.mock("@/lib/admin/seo/drafts", () => ({
  readSeoDraft: m.read,
  reviewSeoDraft: m.review,
  saveSeoDraft: m.save,
}));
vi.mock("@/lib/admin/publish/github", () => ({
  publisherConfig: m.publisher,
  withEditorialGitHub: (
    _config: unknown,
    callback: (client: unknown) => unknown
  ) => callback({}),
}));
vi.mock("@/lib/admin/publish/content-pr", () => ({
  createSeoPull: m.create,
  PublicationConflict: class extends Error {
    constructor(readonly reason: string) {
      super(reason);
    }
  },
}));

const origin = "https://portfolio.example";
const baseSha = "a".repeat(40);
const revision = "c20bbb24-16ce-4d3e-9700-64c083286820";
const version = { baseSha, revision };
const snapshot = { ...version, content: source, images: {} };
const update = (site = origin) =>
  new Request(origin, { method: "PUT", headers: { Origin: site } });
const confirm = (payload: object = { ...version, confirmed: true }) =>
  new Request(origin, {
    method: "POST",
    headers: { Origin: origin, "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

beforeEach(() => {
  vi.resetAllMocks();
  m.auth.mockReturnValue({ origin });
  m.session.mockResolvedValue(true);
  m.config.mockReturnValue({ baseSha, token: "synthetic" });
  m.publisher.mockReturnValue({});
  m.form.mockResolvedValue({ ...version, content: source });
  m.save.mockResolvedValue(snapshot);
  m.read.mockResolvedValue(snapshot);
  m.review.mockReturnValue({ content: source, images: [] });
  m.create.mockImplementation(async (_client, _version, _content, recheck) => {
    await recheck();
    return { status: "opened", number: 123, draft: true };
  });
});

describe("SEO editorial API", () => {
  it("denies wrong host, origin, or session before writing", async () => {
    m.auth.mockReturnValueOnce(null);
    expect((await PUT(update())).status).toBe(404);
    expect((await PUT(update("https://other.example"))).status).toBe(403);
    m.session.mockResolvedValueOnce(false);
    expect((await PUT(update())).status).toBe(401);
    m.session.mockResolvedValueOnce(false);
    expect((await POST(confirm())).status).toBe(401);
    expect(m.save).not.toHaveBeenCalled();
    expect(m.create).not.toHaveBeenCalled();
  });

  it("validates upload and reports version conflicts with private caching", async () => {
    m.config.mockReturnValueOnce(null);
    expect((await PUT(update())).status).toBe(503);
    m.form.mockRejectedValueOnce(new ProfilePortraitError("size"));
    expect((await PUT(update())).status).toBe(413);
    m.form.mockRejectedValueOnce(new ProfilePortraitError("type"));
    expect((await PUT(update())).status).toBe(422);
    m.form.mockRejectedValueOnce(new Error("invalid"));
    expect((await PUT(update())).status).toBe(400);
    m.save.mockResolvedValueOnce(null);
    expect((await PUT(update())).status).toBe(409);
    m.save.mockRejectedValueOnce(new Error("synthetic"));
    expect((await PUT(update())).status).toBe(503);
    const saved = await PUT(update());
    expect(saved.headers.get("cache-control")).toContain("no-store");
    expect(saved.headers.get("x-robots-tag")).toContain("noindex");
    expect(await saved.json()).toEqual(snapshot);
  });

  it("requires a complete exact revision and reconfirms before creating the draft PR", async () => {
    m.publisher.mockReturnValueOnce(null);
    expect((await POST(confirm())).status).toBe(503);
    expect((await POST(confirm({ ...version, confirmed: false }))).status).toBe(
      400
    );
    expect(
      (
        await POST(
          confirm({ ...version, confirmed: true, baseSha: "b".repeat(40) })
        )
      ).status
    ).toBe(409);
    m.read.mockResolvedValueOnce({ ...snapshot, revision: null });
    expect(await (await POST(confirm())).json()).toMatchObject({
      status: "revision-changed",
    });
    m.review.mockReturnValueOnce(null);
    expect(await (await POST(confirm())).json()).toMatchObject({
      status: "no-changes",
    });
    m.review.mockImplementationOnce(() => {
      throw new Error("incomplete");
    });
    expect(await (await POST(confirm())).json()).toMatchObject({
      status: "invalid",
    });
    m.create.mockRejectedValueOnce(new PublicationConflict("base-changed"));
    expect((await POST(confirm())).status).toBe(409);
    m.create.mockRejectedValueOnce(new Error("unexpected"));
    expect((await POST(confirm())).status).toBe(503);
    const result = await POST(confirm());
    expect(result.headers.get("cache-control")).toContain("no-store");
    expect(await result.json()).toMatchObject({
      status: "opened",
      draft: true,
    });
    expect(m.create.mock.lastCall?.[1]).toEqual(version);
  });
});
