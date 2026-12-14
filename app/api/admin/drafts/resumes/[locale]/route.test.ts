// @vitest-environment node
import { beforeEach, expect, it, vi } from "vitest";

import { ResumePdfError } from "@/lib/admin/resumes/pdf";
import { DELETE, GET, PUT } from "./route";

const { host, session, config, read, write, pdf } = vi.hoisted(() => ({
  host: vi.fn(),
  session: vi.fn(),
  config: vi.fn(),
  read: vi.fn(),
  write: vi.fn(),
  pdf: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/admin/auth", () => ({
  adminAuthForHost: host,
  hasAdminSession: session,
}));
vi.mock("@/lib/admin/draft/store", () => ({ draftConfig: config }));
vi.mock("@/lib/admin/resumes/store", () => ({
  readResumeRevision: read,
  writeResumeDraft: write,
}));
vi.mock("@/lib/admin/resumes/pdf", async (original) => ({
  ...(await original<typeof import("@/lib/admin/resumes/pdf")>()),
  readPdfRequest: pdf,
}));

const baseSha = "a".repeat(40);
const revision = "35e5844d-5552-49d5-b8ea-0080e4c5ff9b";
const origin = "https://example.test";
const bytes = Buffer.from("synthetic");
const context = { params: Promise.resolve({ locale: "en" }) };
const req = (method: string, headers: Record<string, string> = {}) =>
  new Request(`${origin}/api/admin/drafts/resumes/en?revision=${revision}`, {
    method,
    headers: { Origin: origin, "x-resume-base": baseSha, ...headers },
  });

beforeEach(() => {
  vi.resetAllMocks();
  host.mockReturnValue({ origin });
  session.mockResolvedValue(true);
  config.mockReturnValue({ baseSha, token: "test-only" });
  pdf.mockResolvedValue(bytes);
  read.mockResolvedValue({
    baseSha,
    revision,
    base64: bytes.toString("base64"),
  });
  write.mockResolvedValue({
    baseSha,
    revision,
    size: bytes.length,
    locale: "en",
  });
});

it("requires correct host, locale, origin, owner and configuration before reading a private draft or writing", async () => {
  expect(
    (await GET(req("GET"), { params: Promise.resolve({ locale: "de" }) }))
      .status
  ).toBe(404);
  expect(
    (await PUT(req("PUT", { Origin: "https://wrong.test" }), context)).status
  ).toBe(403);
  session.mockResolvedValueOnce(false);
  expect((await GET(req("GET"), context)).status).toBe(401);
  host.mockReturnValueOnce(null);
  expect((await PUT(req("PUT"), context)).status).toBe(404);
  config.mockReturnValueOnce(null);
  expect((await DELETE(req("DELETE"), context)).status).toBe(503);
  expect(read).not.toHaveBeenCalled();
  expect(pdf).not.toHaveBeenCalled();
});

it("only returns an exact attachment without sharing or indexing", async () => {
  const download = await GET(req("GET"), context);
  expect(download.headers.get("Content-Disposition")).toBe(
    'attachment; filename="ruanvalente-resume-en.pdf"'
  );
  expect(download.headers.get("Cache-Control")).toBe("private, no-store");
  expect(download.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
  expect(Buffer.from(await download.arrayBuffer())).toEqual(bytes);
  read.mockResolvedValueOnce(null);
  expect((await GET(req("GET"), context)).status).toBe(404);
  expect((await GET(new Request(origin), context)).status).toBe(404);
  read.mockRejectedValueOnce(new Error("private"));
  expect((await GET(req("GET"), context)).status).toBe(503);
});

it("validates data, preserves CAS and discards without parsing a PDF", async () => {
  expect(
    (await PUT(req("PUT", { "x-resume-base": "short" }), context)).status
  ).toBe(400);
  expect(
    (await PUT(req("PUT", { "x-resume-base": "b".repeat(40) }), context)).status
  ).toBe(409);
  pdf.mockRejectedValueOnce(new ResumePdfError("format"));
  expect((await PUT(req("PUT"), context)).status).toBe(422);
  pdf.mockRejectedValueOnce(new ResumePdfError("size"));
  expect((await PUT(req("PUT"), context)).status).toBe(413);
  expect((await PUT(req("PUT"), context)).status).toBe(200);
  expect(write).toHaveBeenLastCalledWith(
    expect.any(Object),
    "en",
    { baseSha, revision: null },
    bytes
  );
  write.mockResolvedValueOnce(null);
  expect((await DELETE(req("DELETE"), context)).status).toBe(409);
  expect(write).toHaveBeenLastCalledWith(
    expect.any(Object),
    "en",
    { baseSha, revision: null },
    null
  );
  write.mockRejectedValueOnce(new Error("unavailable"));
  expect((await DELETE(req("DELETE"), context)).status).toBe(503);
});
