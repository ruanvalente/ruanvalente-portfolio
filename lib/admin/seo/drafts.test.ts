// @vitest-environment node
import sharp from "sharp";
import { beforeEach, describe, expect, it, vi } from "vitest";
import source from "@/content/seo.json";
import * as seo from "@/lib/published-seo";
import { seoImageSize } from "@/lib/seo-content";

import { readSeoDraft, reviewSeoDraft, saveSeoDraft } from "./drafts";
import { normalizeSeoImage } from "./media";
import { readSeoForm } from "./read-form";

vi.mock("server-only", () => ({}));
const blob = vi.hoisted(() => ({
  get: vi.fn(),
  put: vi.fn(),
  Precondition: class extends Error {},
}));
vi.mock("@vercel/blob", () => ({
  get: blob.get,
  put: blob.put,
  BlobPreconditionFailedError: blob.Precondition,
}));
const config = { token: "synthetic", baseSha: "a".repeat(40) };
const revision = "c20bbb24-16ce-4d3e-9700-64c083286820";
const published = {
  revision: null,
  baseSha: config.baseSha,
  content: source,
  images: {},
};
const changed = {
  ...source,
  en: { ...source.en, title: "Synthetic Title", alt: "Solid color" },
};
const edit = { ...published, content: changed, media: null, rebase: false };
function stored(record: unknown) {
  return {
    statusCode: 200,
    blob: { etag: "etag" },
    stream: new Response(JSON.stringify(record)).body,
  };
}
async function sample() {
  const buffer = await sharp({
    create: { ...seoImageSize, channels: 3, background: "#464252" },
  })
    .withMetadata()
    .png()
    .toBuffer();
  return new File([new Uint8Array(buffer)], "synthetic.png", {
    type: "image/png",
  });
}
function request(form: FormData) {
  return new Request("https://portfolio.example", {
    method: "PUT",
    body: form,
  });
}
function fields() {
  const form = new FormData();
  form.set("baseSha", config.baseSha);
  form.set("revision", "");
  form.set("content", JSON.stringify(changed));
  return form;
}

beforeEach(() => {
  blob.get.mockReset().mockResolvedValue(null);
  blob.put.mockReset().mockResolvedValue({});
});

describe("SEO revision storage and publication", () => {
  it("falls back to public metadata and keeps it unchanged when saving", async () => {
    expect(await readSeoDraft(config)).toEqual(published);
    expect(reviewSeoDraft(published)).toBeNull();
    const result = await saveSeoDraft(config, edit);
    expect(result?.content.en.title).toBe("Synthetic Title");
    expect(reviewSeoDraft(result!)?.images).toEqual([]);
    expect(source.en.title).not.toBe("Synthetic Title");
    expect(blob.put).toHaveBeenCalledWith(
      "portfolio-admin/v1/drafts/seo.json",
      expect.any(String),
      expect.objectContaining({ access: "private", allowOverwrite: false })
    );
  });

  it("preserves independently stored uploads and accepts only server-generated asset paths", async () => {
    const normalized = await normalizeSeoImage(await sample());
    const first = await saveSeoDraft(config, {
      ...edit,
      media: { language: "en", image: normalized },
    });
    expect(first?.content.en.image).toBe(normalized.path);
    expect(first?.content["pt-BR"].image).toBe(source["pt-BR"].image);
    blob.get.mockResolvedValueOnce(stored(first));
    const second = await saveSeoDraft(config, {
      ...edit,
      revision: first!.revision,
      content: { ...changed, en: { ...changed.en, image: source.en.image } },
      media: { language: "pt-BR", image: normalized },
    });
    expect(second?.images).toEqual({ en: normalized, "pt-BR": normalized });
    expect(blob.put.mock.lastCall?.[2]).toMatchObject({ ifMatch: "etag" });
    blob.get.mockResolvedValueOnce(stored(second));
    const reverted = await saveSeoDraft(config, {
      ...edit,
      revision: second!.revision,
      media: { language: "en", image: null },
    });
    expect(reverted?.content.en.image).toBeNull();
    expect(reverted?.images).toEqual({ "pt-BR": normalized });
    expect(reviewSeoDraft(first!)?.images).toEqual([normalized]);
    const unapproved = { ...first!, images: {} };
    expect(() => reviewSeoDraft(unapproved)).toThrow("não pertence");
    const metadata = await sharp(
      Buffer.from(normalized.base64, "base64")
    ).metadata();
    expect(metadata).toMatchObject({ ...seoImageSize, format: "webp" });
    expect(metadata.exif).toBeUndefined();
  });

  it("preserves an explicit default image after rebasing onto a new deployment", async () => {
    const image = (letter: string) => `/portfolio-og-${letter.repeat(32)}.webp`;
    const custom = {
      en: { ...source.en, image: image("a"), alt: "Illustration" },
      "pt-BR": { ...source["pt-BR"], image: image("b"), alt: "Ilustração" },
    };
    const nextConfig = { ...config, baseSha: "b".repeat(40) };
    const read = vi.spyOn(seo, "readPublishedSeo").mockReturnValue(custom);
    try {
      const saved = await saveSeoDraft(config, {
        ...edit,
        content: custom,
        media: { language: "en", image: null },
      });
      expect(saved?.content.en.image).toBeNull();
      const previousRecord = JSON.parse(blob.put.mock.lastCall![1]);
      const deployed = {
        en: custom.en,
        "pt-BR": { ...custom["pt-BR"], image: image("c") },
      };
      read.mockReturnValue(deployed);
      const change = {
        ...edit,
        baseSha: nextConfig.baseSha,
        revision: saved!.revision,
        content: { ...deployed, en: { ...deployed.en, image: image("f") } },
      };
      blob.get.mockResolvedValueOnce(stored(previousRecord));
      expect(await saveSeoDraft(nextConfig, change)).toBeNull();
      blob.get.mockResolvedValueOnce(stored(previousRecord));
      const rebased = await saveSeoDraft(nextConfig, {
        ...change,
        rebase: true,
      });
      expect(rebased?.content.en.image).toBeNull();
      expect(rebased?.content["pt-BR"].image).toBe(image("c"));
      expect(reviewSeoDraft(rebased!)).toEqual({
        content: { ...deployed, en: { ...deployed.en, image: null } },
        images: [],
      });
      const rebasedRecord = JSON.parse(blob.put.mock.lastCall![1]);
      blob.get.mockResolvedValueOnce(stored(rebasedRecord));
      const upload = await normalizeSeoImage(await sample());
      const updated = await saveSeoDraft(nextConfig, {
        ...change,
        revision: rebased!.revision,
        media: { language: "en", image: upload },
      });
      expect(updated?.content.en.image).toBe(upload.path);
      expect(reviewSeoDraft(updated!)?.images).toEqual([upload]);
      expect(JSON.parse(blob.put.mock.lastCall![1]).defaultImages).toEqual([]);
    } finally {
      read.mockRestore();
    }
  });

  it("checks revision, deployed base and ETag even after explicit rebase", async () => {
    const existing = { ...published, revision };
    blob.get.mockResolvedValueOnce(stored(existing));
    expect(await saveSeoDraft(config, edit)).toBeNull();
    const nextConfig = { ...config, baseSha: "b".repeat(40) };
    const change = { ...edit, revision, baseSha: nextConfig.baseSha };
    blob.get.mockResolvedValueOnce(stored(existing));
    expect(await saveSeoDraft(nextConfig, change)).toBeNull();
    expect(blob.put).not.toHaveBeenCalled();
    blob.get.mockResolvedValueOnce(stored(existing));
    blob.put.mockRejectedValueOnce(new blob.Precondition());
    expect(
      await saveSeoDraft(nextConfig, { ...change, rebase: true })
    ).toBeNull();
    expect(blob.put.mock.lastCall?.[2]).toMatchObject({ ifMatch: "etag" });
  });

  it("rejects corrupted private revision data", async () => {
    blob.get.mockResolvedValueOnce(stored({ ...published, revision: "bad" }));
    await expect(readSeoDraft(config)).rejects.toThrow("revision");
    blob.get.mockResolvedValueOnce(
      stored({
        ...published,
        revision,
        images: { en: { path: "/other", base64: "AA" } },
      })
    );
    await expect(readSeoDraft(config)).rejects.toThrow();
  });

  it("normalizes one language per submit and distinguishes reset from upload", async () => {
    expect(await readSeoForm(request(fields()))).toMatchObject({
      baseSha: config.baseSha,
      revision: null,
      content: changed,
      media: null,
      rebase: false,
    });
    const form = fields();
    form.set("language", "pt-BR");
    form.set("image", await sample());
    expect((await readSeoForm(request(form))).media).toMatchObject({
      language: "pt-BR",
      image: { path: expect.stringMatching(/^\/portfolio-og-/) },
    });
    form.delete("image");
    form.set("reset", "true");
    expect((await readSeoForm(request(form))).media).toEqual({
      language: "pt-BR",
      image: null,
    });
    form.set("language", "unsupported");
    await expect(readSeoForm(request(form))).rejects.toThrow("Idioma");
  });

  it("rejects oversized and invalid format before decoding", async () => {
    const form = fields();
    form.set("language", "en");
    form.set(
      "image",
      new File(["synthetic text"], "fake.jpg", { type: "image/jpeg" })
    );
    await expect(readSeoForm(request(form))).rejects.toMatchObject({
      code: "type",
    });
    form.set(
      "image",
      new File([new Uint8Array(2 * 1024 * 1024 + 1)], "large.jpg", {
        type: "image/jpeg",
      })
    );
    await expect(readSeoForm(request(form))).rejects.toMatchObject({
      code: "size",
    });
  });
});
