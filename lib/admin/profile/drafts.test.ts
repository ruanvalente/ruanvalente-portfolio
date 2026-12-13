// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

import source from "@/content/profile.json";
import { parseProfileContent } from "@/lib/profile-content";

import {
  parseProfileDraftVersion,
  readProfileDraft,
  saveProfileDraft,
} from "./drafts";
import {
  confirmProfileVersion,
  prepareProfilePublication,
} from "./publication";
import { readProfileForm } from "./read-form";

vi.mock("server-only", () => ({}));

const storage = vi.hoisted(() => ({ get: vi.fn(), put: vi.fn() }));
vi.mock("@vercel/blob", () => ({
  get: storage.get,
  put: storage.put,
  BlobPreconditionFailedError: class extends Error {},
}));

const baseSha = "a".repeat(40);
const revision = "c20bbb24-16ce-4d3e-9700-64c083286820";
const config = { baseSha, token: "private-fixture" };
const payload = {
  baseSha,
  revision: null,
  translations: source.translations,
  portrait: null,
};
const record = {
  schemaVersion: 1,
  baseSha,
  revision,
  profile: parseProfileContent(source),
  portrait: null,
};

function saved(value = record) {
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(new TextEncoder().encode(JSON.stringify(value)));
      controller.close();
    },
  });
  return { statusCode: 200, blob: { etag: "test-etag" }, stream };
}

beforeEach(() => {
  storage.get.mockReset().mockResolvedValue(null);
  storage.put.mockReset().mockResolvedValue({});
});

describe("private profile draft", () => {
  it("inherits the published content when no draft exists", async () => {
    expect(await readProfileDraft(config)).toEqual({
      baseSha,
      revision: null,
      profile: source,
      portrait: null,
    });
  });

  it("writes only to private storage and uses the existing ETag for subsequent revisions", async () => {
    storage.get.mockResolvedValueOnce(saved());
    const edited = await saveProfileDraft(config, {
      ...payload,
      revision,
      translations: {
        ...source.translations,
        en: { ...source.translations.en, role: "Owner preview" },
      },
    });
    expect(edited?.profile.translations.en.role).toBe("Owner preview");
    expect(edited?.revision).not.toBe(revision);
    expect(storage.put).toHaveBeenCalledWith(
      "portfolio-admin/v1/drafts/profile.json",
      expect.any(String),
      expect.objectContaining({
        access: "private",
        ifMatch: "test-etag",
        allowOverwrite: true,
      })
    );
  });

  it("retains the old draft on conflicts and does not promote a different revision", async () => {
    storage.get.mockResolvedValueOnce(saved()).mockResolvedValueOnce(saved());
    expect(await saveProfileDraft(config, payload)).toBeNull();
    await expect(
      confirmProfileVersion(config, { baseSha, revision: "f".repeat(36) })
    ).rejects.toThrow("revision-changed");
    expect(storage.put).not.toHaveBeenCalled();
  });

  it("requires an explicit rebase without discarding the saved copy", async () => {
    const newBase = "c".repeat(40);
    storage.get.mockResolvedValueOnce(saved()).mockResolvedValueOnce(saved());
    const latestConfig = { ...config, baseSha: newBase };
    const change = { ...payload, revision, baseSha: newBase };
    expect(await saveProfileDraft(latestConfig, change)).toBeNull();
    expect(storage.put).not.toHaveBeenCalled();
    const rebased = await saveProfileDraft(latestConfig, {
      ...change,
      rebase: true,
    });
    expect(rebased?.baseSha).toBe(newBase);
    expect(rebased?.profile.translations).toEqual(source.translations);
  });

  it("rejects malformed revision identifiers", () => {
    expect(parseProfileDraftVersion(baseSha, "")).toEqual({
      baseSha,
      revision: null,
    });
    expect(parseProfileDraftVersion(baseSha, "incorrect")).toBeNull();
    expect(parseProfileDraftVersion("wrong", revision)).toBeNull();
  });

  it("only prepares content that has changed and has both languages complete", () => {
    expect(prepareProfilePublication(record)).toBeNull();
    const changed = structuredClone(record);
    const nextRole =
      source.translations.en.role === "Synthetic QA"
        ? "Another QA title"
        : "Synthetic QA";
    changed.profile.translations.en.role = nextRole;
    expect(prepareProfilePublication(changed)?.file).toContain(nextRole);
    changed.profile.translations["pt-BR"].portraitAlt = "";
    expect(() => prepareProfilePublication(changed)).toThrow(
      "pt-BR.portraitAlt"
    );
  });
});

describe("profile form validation", () => {
  function request(image?: File) {
    const body = new FormData();
    body.set("baseSha", baseSha);
    body.set("revision", "");
    body.set("translations", JSON.stringify(source.translations));
    if (image) body.set("portrait", image);
    return new Request("https://portfolio.example", { method: "PUT", body });
  }

  it("decodes a bounded multipart edit using only the submitted translations", async () => {
    expect(await readProfileForm(request())).toEqual(payload);
  });

  it("rejects an unsupported image and an unrecognized body format", async () => {
    const file = new File(["plain text"], "fixture.png", { type: "image/png" });
    await expect(readProfileForm(request(file))).rejects.toMatchObject({
      code: "type",
    });
    await expect(
      readProfileForm(
        new Request("https://portfolio.example", { method: "PUT", body: "{ }" })
      )
    ).rejects.toThrow("Invalid profile form type");
  });
});
