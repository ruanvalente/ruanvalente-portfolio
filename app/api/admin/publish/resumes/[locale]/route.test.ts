// @vitest-environment node
import { beforeEach, expect, it, vi } from "vitest";

import { ResumePdfError } from "@/lib/admin/resumes/pdf";
import { POST } from "./route";

const { auth, config, publisher, withGitHub, create, snapshot, parse } =
  vi.hoisted(() => ({
    auth: vi.fn(),
    config: vi.fn(),
    publisher: vi.fn(),
    withGitHub: vi.fn(),
    create: vi.fn(),
    snapshot: vi.fn(),
    parse: vi.fn(),
  }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/admin/auth", () => ({
  adminAuthForHost: vi.fn(),
  hasAdminSession: vi.fn(),
}));
vi.mock("@/lib/admin/draft/json-request", async (original) => ({
  ...(await original<typeof import("@/lib/admin/draft/json-request")>()),
  authorizeEditorialJsonWrite: auth,
}));
vi.mock("@/lib/admin/draft/store", async (original) => ({
  ...(await original<typeof import("@/lib/admin/draft/store")>()),
  draftConfig: config,
}));
vi.mock("@/lib/admin/publish/content-pr", async (original) => ({
  ...(await original<typeof import("@/lib/admin/publish/content-pr")>()),
  createResumePull: create,
}));
vi.mock("@/lib/admin/publish/github", () => ({
  publisherConfig: publisher,
  withEditorialGitHub: withGitHub,
}));
vi.mock("@/lib/admin/resumes/store", () => ({ readResumeRevision: snapshot }));
vi.mock("@/lib/admin/resumes/pdf", async (original) => ({
  ...(await original<typeof import("@/lib/admin/resumes/pdf")>()),
  validatePdf: parse,
}));

const baseSha = "a".repeat(40);
const revision = "35e5844d-5552-49d5-b8ea-0080e4c5ff9b";
const base64 = Buffer.from("synthetic").toString("base64");
const valid = { baseSha, revision, confirmed: true };
const context = { params: Promise.resolve({ locale: "pt-BR" }) };
const req = (body: string | object = valid) =>
  new Request("https://example.test/resumes/pt-BR", {
    method: "POST",
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

beforeEach(() => {
  vi.resetAllMocks();
  auth.mockResolvedValue(null);
  config.mockReturnValue({ baseSha, token: "test-only" });
  publisher.mockReturnValue({});
  withGitHub.mockImplementation(async (_, operation) => operation({}));
  create.mockImplementation(async (_github, _version, _change, current) => {
    await current();
    return { status: "opened", number: 123, draft: true };
  });
  snapshot.mockResolvedValue({ baseSha, revision, base64 });
});

it("checks owner, locale, config and explicit exact approval before looking up the PDF", async () => {
  auth.mockResolvedValueOnce(new Response(null, { status: 401 }));
  expect((await POST(req(), context)).status).toBe(401);
  expect(
    (await POST(req(), { params: Promise.resolve({ locale: "de" }) })).status
  ).toBe(404);
  publisher.mockReturnValueOnce(null);
  expect((await POST(req(), context)).status).toBe(503);
  for (const body of [
    "not JSON",
    { ...valid, confirmed: false },
    { ...valid, path: "arbitrary" },
    { ...valid, revision: null },
  ]) {
    expect((await POST(req(body), context)).status).toBe(400);
  }
  expect(
    (await POST(req({ ...valid, baseSha: "b".repeat(40) }), context)).status
  ).toBe(409);
  expect(snapshot).not.toHaveBeenCalled();
  expect(create).not.toHaveBeenCalled();
});

it("sends only the validated current locale and rechecks freshness before GitHub writes", async () => {
  const response = await POST(req(), context);
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({
    status: "opened",
    number: 123,
    draft: true,
  });
  expect(parse).toHaveBeenCalledWith(Buffer.from(base64, "base64"));
  expect(create).toHaveBeenCalledWith(
    {},
    { baseSha, revision },
    { locale: "pt-BR", base64 },
    expect.any(Function)
  );
  expect(snapshot).toHaveBeenCalledTimes(2);

  snapshot
    .mockResolvedValueOnce({ baseSha, revision, base64 })
    .mockResolvedValueOnce(null);
  expect((await POST(req(), context)).status).toBe(409);
  parse.mockRejectedValueOnce(new ResumePdfError("format"));
  expect((await POST(req(), context)).status).toBe(422);
  withGitHub.mockRejectedValueOnce(new Error("offline"));
  expect((await POST(req(), context)).status).toBe(503);
});
