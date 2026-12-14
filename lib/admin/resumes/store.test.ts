// @vitest-environment node
import { beforeEach, expect, it, vi } from "vitest";

import {
  readResumeRevision,
  readResumeSnapshot,
  writeResumeDraft,
} from "./store";

const { get, put, Precondition } = vi.hoisted(() => ({
  get: vi.fn(),
  put: vi.fn(),
  Precondition: class extends Error {},
}));
vi.mock("server-only", () => ({}));
vi.mock("@vercel/blob", () => ({
  get,
  put,
  BlobPreconditionFailedError: Precondition,
}));

const baseSha = "a".repeat(40);
const config = { baseSha, token: "test-only" };
const revision = "35e5844d-5552-49d5-b8ea-0080e4c5ff9b";
const base64 = Buffer.from("synthetic").toString("base64");
const buffer = Buffer.from(base64, "base64");

function record(value: unknown, etag = '"first"') {
  return {
    statusCode: 200,
    blob: { etag },
    stream: new Response(JSON.stringify(value)).body,
  };
}

beforeEach(() => {
  get.mockReset().mockResolvedValue(null);
  put.mockReset().mockResolvedValue(undefined);
});

it("returns only metadata for a locale, and bytes only for the exact revision", async () => {
  await expect(readResumeSnapshot(config, "en")).resolves.toEqual({
    locale: "en",
    baseSha,
    revision: null,
    size: null,
  });
  get.mockImplementation(async (path: string) =>
    path.includes("resume-pt-BR") ? record({ baseSha, revision, base64 }) : null
  );
  await expect(readResumeSnapshot(config, "pt-BR")).resolves.toEqual({
    locale: "pt-BR",
    baseSha,
    revision,
    size: buffer.length,
  });
  await expect(readResumeRevision(config, "en", revision)).resolves.toBeNull();
  await expect(readResumeRevision(config, "pt-BR", revision)).resolves.toEqual({
    baseSha,
    revision,
    base64,
  });
  expect(get).toHaveBeenCalledWith(
    "portfolio-admin/v1/drafts/resume-pt-BR.json",
    expect.objectContaining({ access: "private", useCache: false })
  );
});

it("conditionally replaces only the named locale and records a tombstone on discard", async () => {
  get.mockResolvedValueOnce(record({ baseSha, revision, base64 }));
  const saved = await writeResumeDraft(
    config,
    "en",
    { baseSha, revision },
    buffer
  );
  expect(saved).toMatchObject({ baseSha, size: buffer.length, locale: "en" });
  expect(put).toHaveBeenCalledWith(
    "portfolio-admin/v1/drafts/resume-en.json",
    expect.any(String),
    expect.objectContaining({
      access: "private",
      allowOverwrite: true,
      ifMatch: '"first"',
    })
  );
  expect(JSON.parse(put.mock.calls[0][1])).toEqual({
    baseSha,
    revision: saved?.revision,
    base64,
  });
  get.mockResolvedValueOnce(record({ baseSha, revision, base64 }));
  const discarded = await writeResumeDraft(
    config,
    "en",
    { baseSha, revision },
    null
  );
  expect(discarded?.size).toBeNull();
  get.mockResolvedValueOnce(record({ baseSha, revision, base64: null }));
  await expect(readResumeRevision(config, "en", revision)).resolves.toBeNull();
});

it("returns conflict for a changed version or overlapping write", async () => {
  await expect(
    writeResumeDraft(config, "en", { baseSha, revision }, buffer)
  ).resolves.toBeNull();
  put.mockRejectedValueOnce(new Precondition());
  await expect(
    writeResumeDraft(config, "en", { baseSha, revision: null }, buffer)
  ).resolves.toBeNull();
  expect(put).toHaveBeenCalledWith(
    "portfolio-admin/v1/drafts/resume-en.json",
    expect.any(String),
    expect.objectContaining({ access: "private", allowOverwrite: false })
  );
  put.mockRejectedValueOnce(new Error("storage unavailable"));
  await expect(
    writeResumeDraft(config, "en", { baseSha, revision: null }, buffer)
  ).rejects.toThrow("storage unavailable");
});

it("fails closed on invalid records and missing private Blob metadata", async () => {
  get.mockResolvedValueOnce(record({ baseSha, revision, base64: "%%%" }));
  await expect(readResumeSnapshot(config, "en")).rejects.toThrow(
    "Invalid saved resume"
  );
  get.mockResolvedValueOnce({ statusCode: 200, blob: {} });
  await expect(readResumeSnapshot(config, "en")).rejects.toThrow(
    "Resume store unavailable"
  );
});
