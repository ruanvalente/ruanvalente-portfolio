// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

import { PUT } from "@/app/api/admin/drafts/profile/route";
import { POST } from "@/app/api/admin/publish/profile/route";
import { ProfilePortraitError } from "@/lib/admin/profile/portrait";
import { PublicationConflict } from "@/lib/admin/publish/content-pr";

const deps = vi.hoisted(() => ({
  auth: vi.fn(),
  owner: vi.fn(),
  store: vi.fn(),
  form: vi.fn(),
  save: vi.fn(),
  publisher: vi.fn(),
  run: vi.fn(),
  snapshot: vi.fn(),
  prepare: vi.fn(),
  pull: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/admin/auth", () => ({
  adminAuthForHost: deps.auth,
  hasAdminSession: deps.owner,
}));
vi.mock("@/lib/admin/draft/store", async (load) => ({
  ...(await load<typeof import("@/lib/admin/draft/store")>()),
  draftConfig: deps.store,
}));
vi.mock("@/lib/admin/profile/read-form", () => ({
  readProfileForm: deps.form,
}));
vi.mock("@/lib/admin/profile/drafts", async (load) => ({
  ...(await load<typeof import("@/lib/admin/profile/drafts")>()),
  saveProfileDraft: deps.save,
}));
vi.mock("@/lib/admin/profile/publication", () => ({
  confirmProfileVersion: deps.snapshot,
  prepareProfilePublication: deps.prepare,
}));
vi.mock("@/lib/admin/publish/content-pr", async (load) => ({
  ...(await load<typeof import("@/lib/admin/publish/content-pr")>()),
  createProfilePull: deps.pull,
}));
vi.mock("@/lib/admin/publish/github", async (load) => ({
  ...(await load<typeof import("@/lib/admin/publish/github")>()),
  publisherConfig: deps.publisher,
  withEditorialGitHub: deps.run,
}));

const origin = "https://portfolio.example";
const baseSha = "a".repeat(40);
const revision = "b".repeat(36);
const version = { baseSha, revision };
const stored = { ...version, profile: { title: "fixture" } };
const reviewed = { file: "approved-profile", portrait: null };
const github = { fixture: true };

function write(from = origin) {
  return PUT(
    new Request(`${origin}/api/admin/drafts/profile`, {
      method: "PUT",
      headers: { origin: from },
    })
  );
}
function publish(
  body: unknown = { ...version, confirmed: true },
  from = origin,
  type = "application/json"
) {
  return POST(
    new Request(`${origin}/api/admin/publish/profile`, {
      method: "POST",
      headers: { origin: from, "Content-Type": type },
      body: JSON.stringify(body),
    })
  );
}

beforeEach(() => {
  deps.auth.mockReset().mockReturnValue({ origin });
  deps.owner.mockReset().mockResolvedValue(true);
  deps.store.mockReset().mockReturnValue({ token: "fixture", baseSha });
  deps.form.mockReset().mockResolvedValue(version);
  deps.save.mockReset().mockResolvedValue(stored);
  deps.publisher.mockReset().mockReturnValue({ installationId: "44" });
  deps.run.mockReset().mockImplementation((_config, fn) => fn(github));
  deps.snapshot.mockReset().mockResolvedValue(stored);
  deps.prepare.mockReset().mockReturnValue(reviewed);
  deps.pull
    .mockReset()
    .mockResolvedValue({ status: "opened", number: 95, draft: true });
});

describe("profile draft route", () => {
  it("refuses disabled, cross-origin, guest and unconfigured requests before media parsing", async () => {
    deps.auth.mockReturnValueOnce(null);
    expect((await write()).status).toBe(404);
    expect((await write("https://other.example")).status).toBe(403);
    deps.owner.mockResolvedValueOnce(false);
    expect((await write()).status).toBe(401);
    deps.store.mockReturnValueOnce(null);
    expect((await write()).status).toBe(503);
    expect(deps.form).not.toHaveBeenCalled();
  });

  it("keeps invalid media and stale revisions out of private storage", async () => {
    deps.form.mockRejectedValueOnce(new ProfilePortraitError("size"));
    expect((await write()).status).toBe(413);
    deps.form.mockRejectedValueOnce(new ProfilePortraitError("type"));
    expect((await write()).status).toBe(422);
    deps.form.mockRejectedValueOnce(new Error("bad form"));
    expect((await write()).status).toBe(400);
    expect(deps.save).not.toHaveBeenCalled();
    deps.save.mockResolvedValueOnce(null);
    expect((await write()).status).toBe(409);
  });

  it("stores a valid private draft and never caches it", async () => {
    const response = await write();
    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(await response.json()).toEqual(stored);
    deps.save.mockRejectedValueOnce(new Error("fixture failure"));
    expect((await write()).status).toBe(503);
  });
});

describe("profile publication route", () => {
  it("requires the owner and configured publisher, even for an otherwise valid revision", async () => {
    deps.auth.mockReturnValueOnce(null);
    expect((await publish()).status).toBe(404);
    expect((await publish(undefined, "https://other.example")).status).toBe(
      403
    );
    deps.owner.mockResolvedValueOnce(false);
    expect((await publish()).status).toBe(401);
    deps.publisher.mockReturnValueOnce(null);
    expect((await publish()).status).toBe(503);
    expect(deps.run).not.toHaveBeenCalled();
  });

  it.each([
    [{ ...version, confirmed: false }, "application/json"],
    [{ ...version, path: "other", confirmed: true }, "application/json"],
    [{ ...version, confirmed: true }, "text/plain"],
    [
      { ...version, revision: "a".repeat(600), confirmed: true },
      "application/json",
    ],
  ] as const)(
    "rejects unconfirmed input or unknown fields",
    async (body, type) => {
      expect((await publish(body, origin, type)).status).toBe(400);
      expect(deps.snapshot).not.toHaveBeenCalled();
    }
  );

  it("does not request GitHub access on a stale, incomplete or unchanged review", async () => {
    deps.snapshot.mockRejectedValueOnce(
      new PublicationConflict("revision-changed")
    );
    expect((await publish()).status).toBe(409);
    deps.prepare.mockReturnValueOnce(null);
    const unchanged = await publish();
    expect(unchanged.status).toBe(422);
    expect(await unchanged.json()).toEqual({ status: "no-changes" });
    deps.prepare.mockImplementationOnce(() => {
      throw new Error("Incomplete");
    });
    expect((await publish()).status).toBe(422);
    expect(deps.run).not.toHaveBeenCalled();
  });

  it("passes only validated stored content to the publisher, rechecking its revision", async () => {
    deps.pull.mockImplementationOnce(
      async (_client, _version, _content, confirm) => {
        await confirm();
        return { status: "opened", number: 95, draft: true };
      }
    );
    const response = await publish();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      status: "opened",
      number: 95,
      draft: true,
    });
    expect(deps.pull).toHaveBeenCalledWith(
      github,
      version,
      reviewed,
      expect.any(Function)
    );
    expect(deps.snapshot).toHaveBeenCalledTimes(2);

    deps.run.mockRejectedValueOnce(new Error("provider unavailable"));
    expect((await publish()).status).toBe(503);
  });
});
