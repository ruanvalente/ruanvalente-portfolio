// @vitest-environment node
import { beforeEach, expect, it, vi } from "vitest";

import { CopyContentError } from "@/lib/copy-content";
import { readPublishedCopy } from "@/lib/published-copy";

import { PUT } from "../../drafts/copy/route";
import { POST } from "./route";

const {
  authorize,
  config,
  save,
  parse,
  confirm,
  changed,
  publisher,
  client,
  publish,
} = vi.hoisted(() => ({
  authorize: vi.fn(),
  config: vi.fn(),
  save: vi.fn(),
  parse: vi.fn(),
  confirm: vi.fn(),
  changed: vi.fn(),
  publisher: vi.fn(),
  client: vi.fn(),
  publish: vi.fn(),
}));

vi.mock("@/lib/admin/draft/json-request", () => ({
  authorizeEditorialJsonWrite: authorize,
  editorialJsonReply: (status: string, code: number, message?: string) =>
    Response.json({ status, message }, { status: code }),
}));
vi.mock("@/lib/admin/draft/store", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  draftConfig: config,
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/admin/copy/drafts", () => ({
  saveCopyDraft: save,
  parseCopyWrite: parse,
}));
vi.mock("@/lib/admin/copy/publication", () => ({
  confirmCopyVersion: confirm,
  copyChanged: changed,
}));
vi.mock("@/lib/admin/publish/github", () => ({
  publisherConfig: publisher,
  withEditorialGitHub: client,
}));
vi.mock("@/lib/admin/publish/content-pr", () => ({
  createCopyPull: publish,
  PublicationConflict: class extends Error {
    constructor(public reason: string) {
      super(reason);
    }
  },
}));

const baseSha = "a".repeat(40);
const revision = "35e5844d-5552-49d5-b8ea-0080e4c5ff9b";
const request = (body: unknown) =>
  new Request("https://example.test/admin", {
    method: "POST",
    body: JSON.stringify(body),
  });
const data = () => ({ baseSha, revision, copy: readPublishedCopy() });

beforeEach(() => {
  vi.resetAllMocks();
  config.mockReturnValue({ baseSha });
  publisher.mockReturnValue({});
  authorize.mockResolvedValue(null);
  parse.mockImplementation((input) => input);
  save.mockResolvedValue(data());
  confirm.mockResolvedValue(data());
  changed.mockReturnValue(true);
  client.mockImplementation((_config, run) => run({}));
  publish.mockImplementation(async (_github, _version, _copy, recheck) => {
    await recheck();
    return { number: 83, draft: true };
  });
});

it("authenticates before using storage and distinguishes invalid writes and collisions", async () => {
  authorize.mockResolvedValueOnce(new Response(null, { status: 401 }));
  expect((await PUT(request(data()))).status).toBe(401);
  expect(config).not.toHaveBeenCalled();
  config.mockReturnValueOnce(null);
  expect((await PUT(request(data()))).status).toBe(503);
  parse.mockImplementationOnce(() => {
    throw new CopyContentError("invalid");
  });
  expect((await PUT(request(data()))).status).toBe(400);
  save.mockResolvedValueOnce(null);
  expect((await PUT(request(data()))).status).toBe(409);
  save.mockRejectedValueOnce(new Error("offline"));
  expect((await PUT(request(data()))).status).toBe(503);
  const saved = await PUT(request(data()));
  expect(saved.status).toBe(200);
  expect(saved.headers.get("Cache-Control")).toBe("private, no-store");
});

it("requires confirmation, an actual change, and guarded publication of the reviewed copy", async () => {
  authorize.mockResolvedValueOnce(new Response(null, { status: 403 }));
  expect(
    (await POST(request({ confirmed: true, baseSha, revision }))).status
  ).toBe(403);
  publisher.mockReturnValueOnce(null);
  expect(
    (await POST(request({ confirmed: true, baseSha, revision }))).status
  ).toBe(503);
  expect((await POST(request({ baseSha, revision }))).status).toBe(400);
  changed.mockReturnValueOnce(false);
  expect(
    (await POST(request({ confirmed: true, baseSha, revision }))).status
  ).toBe(422);
  expect(publish).not.toHaveBeenCalled();
  confirm.mockClear();
  const result = await POST(request({ confirmed: true, baseSha, revision }));
  expect(await result.json()).toMatchObject({ draft: true, number: 83 });
  expect(confirm).toHaveBeenCalledTimes(2);
  expect(publish).toHaveBeenCalledWith(
    {},
    { baseSha, revision },
    readPublishedCopy(),
    expect.any(Function)
  );
});

it("returns conflicts, validation failures, and upstream failure distinctly", async () => {
  const { PublicationConflict } =
    await import("@/lib/admin/publish/content-pr");
  const input = () => request({ confirmed: true, baseSha, revision });
  confirm.mockRejectedValueOnce(new PublicationConflict("revision-changed"));
  expect((await POST(input())).status).toBe(409);
  confirm.mockRejectedValueOnce(new CopyContentError("invalid"));
  expect((await POST(input())).status).toBe(422);
  confirm.mockRejectedValueOnce(new Error("offline"));
  expect((await POST(input())).status).toBe(503);
});
