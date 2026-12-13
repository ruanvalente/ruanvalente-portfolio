// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

import { publishedExperienceDraft } from "@/lib/experiences";
import { POST } from "./route";

const deps = vi.hoisted(() => ({
  auth: vi.fn(),
  session: vi.fn(),
  draftConfig: vi.fn(),
  readDraft: vi.fn(),
  publisherConfig: vi.fn(),
  withClient: vi.fn(),
  createPull: vi.fn(),
  remember: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/admin/auth", () => ({
  adminAuthForHost: deps.auth,
  hasAdminSession: deps.session,
}));
vi.mock("@/lib/admin/draft/store", async (load) => ({
  ...(await load<typeof import("@/lib/admin/draft/store")>()),
  draftConfig: deps.draftConfig,
  readDraft: deps.readDraft,
}));
vi.mock("@/lib/admin/publish/github", async (load) => ({
  ...(await load<typeof import("@/lib/admin/publish/github")>()),
  publisherConfig: deps.publisherConfig,
  withEditorialGitHub: deps.withClient,
}));
vi.mock("@/lib/admin/publish/content-pr", async (load) => ({
  ...(await load<typeof import("@/lib/admin/publish/content-pr")>()),
  createExperiencePull: deps.createPull,
}));

vi.mock("@/lib/admin/publish/status/history", () => ({
  rememberPublication: deps.remember,
}));

const origin = "https://admin.example.test";
const version = {
  baseSha: "a".repeat(40),
  revision: "c20bbb24-16ce-4d3e-9700-64c083286820",
};
const confirm = { ...version, confirmed: true };
const client = { fake: true };

function submit(data: unknown = confirm, from = origin) {
  return POST(
    new Request(`${origin}/api/admin/publish/experiences`, {
      method: "POST",
      headers: { origin: from, "Content-Type": "application/json" },
      body: JSON.stringify(data),
    })
  );
}

function savedDraft() {
  const content = structuredClone(publishedExperienceDraft());
  content.experiences[0].translations.en.title = "Synthetic QA";
  return {
    ...version,
    content,
    updatedAt: "2026-12-13T00:00:00Z",
    persisted: true,
  };
}

beforeEach(() => {
  deps.auth.mockReset().mockReturnValue({ origin });
  deps.session.mockReset().mockResolvedValue(true);
  deps.draftConfig
    .mockReset()
    .mockReturnValue({ baseSha: version.baseSha, token: "fixture" });
  deps.readDraft.mockReset().mockImplementation(async () => savedDraft());
  deps.publisherConfig.mockReset().mockReturnValue({ fake: "configuration" });
  deps.withClient
    .mockReset()
    .mockImplementation(async (_config, run) => run(client));
  deps.remember.mockReset().mockResolvedValue(undefined);
  deps.createPull.mockReset().mockResolvedValue({
    status: "opened",
    number: 123,
    headSha: "d".repeat(40),
    draft: true,
  });
});

describe("publication route", () => {
  it("denies a disabled environment, another origin, or a missing owner session before reading anything", async () => {
    deps.auth.mockReturnValueOnce(null);
    expect((await submit()).status).toBe(404);
    expect((await submit(confirm, "https://other.example.test")).status).toBe(
      403
    );
    deps.session.mockResolvedValueOnce(false);
    expect((await submit()).status).toBe(401);
    deps.publisherConfig.mockReturnValueOnce(null);
    expect((await submit()).status).toBe(503);
    expect(deps.readDraft).not.toHaveBeenCalled();
    expect(deps.withClient).not.toHaveBeenCalled();
  });

  it.each([
    { ...confirm, confirmed: false },
    { ...confirm, file: ".github/workflows/other.yml" },
    { ...confirm, baseSha: "not-a-sha" },
    { ...confirm, revision: "wrong" },
    { ...confirm, extra: "a".repeat(600) },
    null,
  ])(
    "does not accept incomplete confirmation or unrelated payload fields",
    async (body) => {
      expect((await submit(body)).status).toBe(400);
      expect(deps.readDraft).not.toHaveBeenCalled();
      expect(deps.withClient).not.toHaveBeenCalled();
    }
  );

  it("blocks a stale base and a replaced revision without requesting credentials", async () => {
    const base = await submit({ ...confirm, baseSha: "f".repeat(40) });
    expect(base.status).toBe(409);
    expect(await base.json()).toEqual({ status: "base-changed" });

    deps.readDraft.mockResolvedValueOnce({ ...savedDraft(), persisted: false });
    const revision = await submit();
    expect(revision.status).toBe(409);
    expect(await revision.json()).toEqual({ status: "revision-changed" });
    expect(deps.withClient).not.toHaveBeenCalled();
  });

  it("blocks incomplete translations and unchanged content independently of the UI", async () => {
    const draft = savedDraft();
    draft.content.experiences[0].translations.en.title = "";
    deps.readDraft.mockResolvedValueOnce(draft);
    const invalid = await submit();
    expect(invalid.status).toBe(422);
    expect(await invalid.json()).toEqual({ status: "invalid" });
    deps.readDraft.mockResolvedValueOnce({
      ...draft,
      content: publishedExperienceDraft(),
    });
    const noChanges = await submit();
    expect(noChanges.status).toBe(422);
    expect(await noChanges.json()).toEqual({ status: "no-changes" });
    expect(deps.withClient).not.toHaveBeenCalled();
  });

  it("sends only data derived from the reviewed stored content and confirms the PR without cache", async () => {
    deps.createPull.mockImplementationOnce(
      async (_gh, _version, _file, check) => {
        await check();
        return {
          status: "opened",
          number: 123,
          headSha: "d".repeat(40),
          draft: true,
        };
      }
    );
    const response = await submit();
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(await response.json()).toEqual({
      status: "opened",
      number: 123,
      headSha: "d".repeat(40),
      draft: true,
    });
    expect(deps.readDraft).toHaveBeenCalledTimes(2);
    expect(deps.createPull).toHaveBeenCalledWith(
      client,
      version,
      expect.stringContaining("Synthetic QA"),
      expect.any(Function)
    );
  });

  it("keeps a confirmed PR visible if writing the private history fails", async () => {
    deps.remember.mockRejectedValue(new Error("private credential"));
    const response = await submit();
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      status: "opened",
      number: 123,
      historyPending: true,
    });
    expect(deps.remember).toHaveBeenCalledWith(
      "fixture",
      version,
      expect.objectContaining({ number: 123 })
    );
  });

  it("keeps private details out of failure responses", async () => {
    deps.createPull.mockRejectedValue(new Error("private fixture token"));
    const response = await submit();
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ status: "unavailable" });
  });
});
