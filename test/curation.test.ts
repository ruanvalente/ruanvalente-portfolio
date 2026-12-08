import { describe, expect, it } from "vitest";

import {
  CHALLENGES,
  CURATED_TOTAL,
  PROJECT_LIST,
  SHOWCASE,
} from "@/constants/config";

const REAL_LINK =
  /^https:\/\/(github\.com\/ruanvalente\/|ruanvalente-portfolio\.vercel\.app|daisy-ui-nuxt\.vercel\.app)/;

describe("project curation", () => {
  it("shows 5 showcase items and 9 curated list items", () => {
    expect(SHOWCASE).toHaveLength(5);
    expect(PROJECT_LIST).toHaveLength(9);
    expect(PROJECT_LIST).toHaveLength(CURATED_TOTAL);
    expect(CURATED_TOTAL).toBe(9);
  });

  it("lists every project exactly once across showcase and list", () => {
    const titles = [
      ...SHOWCASE.map((item) => item.title),
      ...PROJECT_LIST.map((project) => project.title),
    ];
    expect(new Set(titles).size).toBe(titles.length);
    expect(titles).toHaveLength(14);
    expect(titles).toContain("DiaBemApp");
  });

  it("lists DiaBem and DiaBemApp separately with their own real repositories", () => {
    const diabem = SHOWCASE.find((item) => item.id === "diabem");
    const diabemApp = SHOWCASE.find((item) => item.id === "diabem-app");

    expect(diabem?.title).toBe("DiaBem");
    expect(diabem?.links?.map((link) => link.href)).toEqual([
      "https://github.com/ruanvalente/diabem",
    ]);
    expect(diabem?.descriptionKey).toBe("projects.descriptions.diabem_pwa");

    expect(diabemApp?.title).toBe("DiaBemApp");
    expect(diabemApp?.links?.map((link) => link.href)).toEqual([
      "https://github.com/ruanvalente/diabemapp",
    ]);
    expect(diabemApp?.descriptionKey).toBe("projects.descriptions.diabem_app");
  });

  it("keeps the showcase ids in their curated order", () => {
    expect(SHOWCASE.map((item) => item.id)).toEqual([
      "vero-preco",
      "ninho",
      "diabem",
      "diabem-app",
      "image-compressor",
    ]);
  });

  it("keeps challenges as secondary mentions of list items only", () => {
    const listTitles = new Set(PROJECT_LIST.map((project) => project.title));
    for (const challenge of CHALLENGES) {
      expect(listTitles.has(challenge.title)).toBe(true);
    }
  });

  it("uses no invented links", () => {
    const hrefs = [
      ...SHOWCASE.flatMap((item) => item.links ?? []).map((link) => link.href),
      ...PROJECT_LIST.flatMap((project) => project.links).map(
        (link) => link.href
      ),
      ...CHALLENGES.map((challenge) => challenge.link),
    ];
    expect(hrefs.length).toBeGreaterThan(0);
    for (const href of hrefs) {
      expect(href).toMatch(REAL_LINK);
    }
  });
});
