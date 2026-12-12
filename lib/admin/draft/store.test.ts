// @vitest-environment node
import { BlobPreconditionFailedError } from "@vercel/blob";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  parseExperienceContent,
  publishedExperienceDraft,
} from "@/lib/experiences";
import {
  draftConfig,
  parseDraftWrite,
  readDraft,
  readDraftJson,
  writeDraft,
} from "./store";

const client = vi.hoisted(() => ({ get: vi.fn(), put: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@vercel/blob", async (load) => ({
  ...(await load<typeof import("@vercel/blob")>()),
  ...client,
}));

const config = { token: "test-only", baseSha: "a".repeat(40) };
const revision = "c20bbb24-16ce-4d3e-9700-64c083286820";
const date = "2026-12-12T10:00:00.000Z";
const content = publishedExperienceDraft();
const base = {
  revision: null,
  baseSha: config.baseSha,
  content,
  operation: "save" as const,
};
const record = {
  version: 1,
  content,
  revision,
  baseSha: config.baseSha,
  updatedAt: date,
};

function stored(value: unknown = record, etag = '"test"') {
  return { statusCode: 200, stream: Response.json(value).body, blob: { etag } };
}

beforeEach(() => {
  client.get.mockReset().mockResolvedValue(null);
  client.put.mockReset().mockResolvedValue({});
});

describe("experience draft data", () => {
  it("requires the dedicated token and exact SHA of the deployed public source", () => {
    const env = {
      ...process.env,
      VERCEL: "1",
      ADMIN_DRAFT_BLOB_TOKEN: config.token,
    };
    expect(draftConfig(env)).toBeNull();
    expect(draftConfig({ ...env, VERCEL_GIT_COMMIT_SHA: "oops" })).toBeNull();
    expect(
      draftConfig({ ...env, VERCEL_GIT_COMMIT_SHA: config.baseSha })
    ).toEqual(config);
    expect(
      draftConfig({ ...env, VERCEL: "", ADMIN_DRAFT_BASE_SHA: config.baseSha })
    ).toEqual(config);
  });

  it("accepts incomplete translations only for drafts and strips unknown keys", () => {
    const partial = structuredClone(content);
    const first = partial.experiences[0];
    first.translations["pt-BR"].title = "";
    Object.assign(first, { ignored: "not stored" });
    Object.assign(first.translations, { en: undefined });
    const result = parseDraftWrite({ ...base, content: partial });
    expect(result.operation).toBe("save");
    if (result.operation !== "save") return;
    expect(result.content.experiences[0].translations).toMatchObject({
      en: { title: "", description: "" },
      "pt-BR": { title: "" },
    });
    expect(result.content.experiences[0]).not.toHaveProperty("ignored");
    expect(() => parseExperienceContent(result.content)).toThrow(
      "non-empty text"
    );
  });

  it("rejects invalid shape, revision, base SHA, operation and oversized payloads", async () => {
    expect(() => parseDraftWrite(null)).toThrow();
    expect(() => parseDraftWrite({ ...base, revision: "?" })).toThrow();
    expect(() => parseDraftWrite({ ...base, baseSha: "x" })).toThrow();
    expect(() => parseDraftWrite({ ...base, operation: "publish" })).toThrow();
    expect(() =>
      parseDraftWrite({ ...base, content: { schemaVersion: 9 } })
    ).toThrow();
    const enormous = structuredClone(content);
    enormous.experiences[0].translations.en.title = "🎭".repeat(70_000);
    expect(() => parseDraftWrite({ ...base, content: enormous })).toThrow(
      "maximum size"
    );
    await expect(
      readDraftJson(Response.json({ title: "emoji: 🎭" }).body, 2)
    ).rejects.toThrow("maximum size");
    await expect(
      readDraftJson(new Response("bad json").body)
    ).rejects.toThrow();
    await expect(readDraftJson(null)).rejects.toThrow("Empty draft");
  });
});

describe("private persistence", () => {
  it("falls back to deployment data without a stored draft", async () => {
    await expect(readDraft(config)).resolves.toMatchObject({
      revision: null,
      baseSha: config.baseSha,
      persisted: false,
      content,
    });
    expect(client.get).toHaveBeenCalledWith(
      "portfolio-admin/v1/drafts/experiences.json",
      expect.objectContaining({
        access: "private",
        useCache: false,
        token: config.token,
      })
    );
  });

  it("returns persisted data, not Blob credentials or URLs", async () => {
    client.get.mockResolvedValueOnce(
      stored({ ...record, discarded: false, url: "private.internal" })
    );
    await expect(readDraft(config)).resolves.toEqual({
      revision,
      baseSha: config.baseSha,
      updatedAt: date,
      persisted: true,
      content,
    });
  });

  it("fails closed for corrupt storage instead of silently replacing it", async () => {
    client.get.mockResolvedValueOnce(stored({ ...record, revision: "bad" }));
    await expect(writeDraft(config, base)).rejects.toThrow(
      "Invalid stored draft"
    );
    client.get.mockResolvedValueOnce({ statusCode: 304, blob: {} });
    await expect(readDraft(config)).rejects.toThrow("Unable to read");
    expect(client.put).not.toHaveBeenCalled();
  });

  it("creates without overwrite, then uses the provider's own version check", async () => {
    const first = await writeDraft(config, base);
    expect(first).toMatchObject({
      persisted: true,
      content,
      revision: expect.any(String),
    });
    expect(client.put.mock.calls[0][2]).toMatchObject({
      access: "private",
      allowOverwrite: false,
    });
    client.get.mockResolvedValueOnce(stored(record));
    const updatedOwnership = { ...base, revision };
    await expect(
      writeDraft({ ...config, baseSha: "b".repeat(40) }, updatedOwnership)
    ).resolves.toMatchObject({ baseSha: config.baseSha, persisted: true });
    expect(client.put.mock.calls[1][2]).toMatchObject({
      access: "private",
      allowOverwrite: true,
      ifMatch: '"test"',
    });
  });

  it("does not overwrite a stale revision or mismatched base from another deployment", async () => {
    client.get.mockResolvedValueOnce(stored(record));
    await expect(writeDraft(config, base)).resolves.toBeNull();
    await expect(
      writeDraft(config, { ...base, baseSha: "b".repeat(40) })
    ).resolves.toBeNull();
    expect(client.put).not.toHaveBeenCalled();
  });

  it("treats both types of provider-side race as a conflict", async () => {
    client.get.mockResolvedValueOnce(stored(record));
    client.put.mockRejectedValueOnce(new BlobPreconditionFailedError());
    await expect(writeDraft(config, { ...base, revision })).resolves.toBeNull();
    client.get
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(stored(record));
    client.put.mockRejectedValueOnce(new Error("already exists"));
    await expect(writeDraft(config, base)).resolves.toBeNull();
  });

  it("keeps a tombstone on discard and distinguishes storage failure from success", async () => {
    client.get.mockResolvedValueOnce(stored(record));
    const discarded = await writeDraft(config, {
      operation: "discard",
      revision,
      baseSha: config.baseSha,
    });
    expect(discarded).toMatchObject({
      persisted: false,
      revision: expect.any(String),
      updatedAt: null,
    });
    expect(JSON.parse(client.put.mock.calls[0][1]).content).toBeNull();
    client.get.mockResolvedValueOnce(
      stored({ ...record, content: null, revision: discarded?.revision })
    );
    await expect(writeDraft(config, { ...base, revision })).resolves.toBeNull();
    await expect(
      writeDraft(config, {
        operation: "discard",
        revision: null,
        baseSha: config.baseSha,
      })
    ).resolves.toMatchObject({ persisted: false });
    client.put.mockRejectedValueOnce(new Error("storage down"));
    await expect(writeDraft(config, base)).rejects.toThrow("storage down");
  });
});
