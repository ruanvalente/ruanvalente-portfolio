// @vitest-environment node
import { beforeEach, expect, it, vi } from "vitest";

import { readPublishedCopy } from "@/lib/published-copy";
import { parseCopyVersion } from "./contract";
import { parseCopyWrite, readCopyDraft, saveCopyDraft } from "./drafts";
import { confirmCopyVersion, copyChanged } from "./publication";

const { get, put, Conflict } = vi.hoisted(() => ({
  get: vi.fn(),
  put: vi.fn(),
  Conflict: class extends Error {},
}));

vi.mock("server-only", () => ({}));
vi.mock("@vercel/blob", () => ({
  get,
  put,
  BlobPreconditionFailedError: Conflict,
}));

const store = { token: "qa-local", baseSha: "a".repeat(40) };
const revision = "35e5844d-5552-49d5-b8ea-0080e4c5ff9b";
const data = () => ({
  baseSha: store.baseSha,
  revision: null,
  rebase: false,
  copy: structuredClone(readPublishedCopy()),
});

function saved(copy = data().copy, baseSha = store.baseSha) {
  get.mockResolvedValueOnce({
    statusCode: 200,
    blob: { etag: '"qa"' },
    stream: new Response(JSON.stringify({ baseSha, revision, copy })).body,
  });
}

beforeEach(() => {
  get.mockReset().mockResolvedValue(null);
  put.mockReset().mockResolvedValue(null);
});

it("uses the published baseline and saves only in private storage", async () => {
  expect(await readCopyDraft(store)).toMatchObject({
    revision: null,
    baseSha: store.baseSha,
  });
  const result = await saveCopyDraft(store, parseCopyWrite(data()));
  expect(result?.revision).toBeTruthy();
  expect(put).toHaveBeenCalledWith(
    "portfolio-admin/v1/drafts/copy.json",
    JSON.stringify(result),
    expect.objectContaining({ access: "private", allowOverwrite: false })
  );
});

it("rejects invalid versions and invalid stored metadata or revision", async () => {
  expect(
    parseCopyVersion({ baseSha: store.baseSha, revision: "x" })
  ).toBeNull();
  expect(() => parseCopyWrite(null)).toThrow(/Revisão/);
  get.mockResolvedValueOnce({ statusCode: 200, blob: {} });
  await expect(readCopyDraft(store)).rejects.toThrow(/unavailable/);
  get.mockResolvedValueOnce({
    statusCode: 200,
    blob: { etag: "qa" },
    stream: new Response("{}").body,
  });
  await expect(readCopyDraft(store)).rejects.toThrow(/revision/);
});

it("rejects a stale save and uses ETag CAS after explicitly confirming the new base", async () => {
  const submitted = { ...data(), revision };
  saved(data().copy, "b".repeat(40));
  await expect(saveCopyDraft(store, submitted)).resolves.toBeNull();
  expect(put).not.toHaveBeenCalled();
  saved(data().copy, "b".repeat(40));
  put.mockRejectedValueOnce(new Conflict());
  await expect(
    saveCopyDraft(store, { ...submitted, rebase: true })
  ).resolves.toBeNull();
  expect(put).toHaveBeenCalledWith(
    expect.any(String),
    expect.any(String),
    expect.objectContaining({ ifMatch: '"qa"', allowOverwrite: true })
  );
});

it("distinguishes a concurrent create from a storage outage", async () => {
  const failure = new Error("outage");
  get.mockResolvedValueOnce(null);
  saved();
  put.mockRejectedValueOnce(failure);
  await expect(saveCopyDraft(store, data())).resolves.toBeNull();
  put.mockRejectedValueOnce(failure);
  await expect(saveCopyDraft(store, data())).rejects.toThrow(failure);
});

it("confirms only an exact saved version and compares with public copy", async () => {
  const original = data();
  expect(copyChanged(original)).toBe(false);
  original.copy.strings.en["nav.contact"] = "New contact";
  expect(copyChanged(original)).toBe(true);
  await expect(
    confirmCopyVersion(store, { baseSha: "b".repeat(40), revision })
  ).rejects.toMatchObject({ reason: "base-changed" });
  await expect(
    confirmCopyVersion(store, { baseSha: store.baseSha, revision })
  ).rejects.toMatchObject({ reason: "revision-changed" });
  saved(original.copy);
  await expect(
    confirmCopyVersion(store, { baseSha: store.baseSha, revision })
  ).resolves.toMatchObject({ revision, copy: original.copy });
});
