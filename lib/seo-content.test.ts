import { describe, expect, it } from "vitest";
import {
  isSeoImagePath,
  parseSeoContent,
  seoComplete,
  seoLimits,
} from "./seo-content";

const copy = {
  title: "Título",
  description: "Descrição",
  alt: "",
  image: null,
};
const data = { en: copy, "pt-BR": copy };
const image = `/portfolio-og-${"a".repeat(32)}.webp`;

describe("editable sharing metadata", () => {
  it("normalizes text without making URL rules part of the editable contract", () => {
    expect(
      parseSeoContent({
        ...data,
        en: { ...copy, title: " Test ", canonical: "/other" },
      }).en
    ).toEqual({ ...copy, title: "Test" });
  });
  it("allows incomplete drafts but requires both languages at publication", () => {
    const incomplete = { ...data, en: { ...copy, title: " " } };
    expect(seoComplete(parseSeoContent(incomplete, true).en)).toBe(false);
    expect(() => parseSeoContent(incomplete)).toThrow();
    expect(() =>
      parseSeoContent({ ...data, en: { ...copy, image } })
    ).toThrow();
    expect(
      parseSeoContent({ ...data, en: { ...copy, image, alt: "Art" } }).en.image
    ).toBe(image);
  });
  it("rejects unbounded text and arbitrary asset paths", () => {
    expect(() =>
      parseSeoContent(
        { ...data, en: { ...copy, title: "x".repeat(seoLimits.title + 1) } },
        true
      )
    ).toThrow();
    for (const path of [
      "https://example.org/image.webp",
      "/portfolio-og-image.webp",
      "../image.webp",
    ]) {
      expect(isSeoImagePath(path)).toBe(false);
      expect(() =>
        parseSeoContent({ ...data, en: { ...copy, image: path } }, true)
      ).toThrow();
    }
  });
});
