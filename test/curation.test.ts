import { describe, expect, it } from "vitest";

import { PROJECT_LIST, SHOWCASE } from "@/constants/config";

const VERIFIED_DEMOS = new Set([
  "https://ruanvalente-portfolio.vercel.app",
  "https://ver-o-preco-marketplace.vercel.app/",
  "https://diabem.vercel.app/",
  "https://image-compressor-web.netlify.app/",
  "https://yube-challenge-frontend-ruanopensuselinux.vercel.app/",
]);

describe("project curation", () => {
  it("lists every project exactly once across showcase and list", () => {
    const titles = [
      ...SHOWCASE.map((item) => item.title),
      ...PROJECT_LIST.map((project) => project.title),
    ];
    expect(new Set(titles).size).toBe(titles.length);
    const ids = [...SHOWCASE, ...PROJECT_LIST].map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(titles).toContain("DiaBemApp");
  });

  it("lists DiaBem and DiaBemApp separately and omits the private repository link", () => {
    const diabem = SHOWCASE.find((item) => item.id === "diabem");
    const diabemApp = SHOWCASE.find((item) => item.id === "diabem-app");

    expect(diabem?.title).toBe("DiaBem");
    expect(
      diabem?.links
        ?.filter(({ kind }) => kind === "repository")
        .map((link) => link.href)
    ).toEqual(["https://github.com/ruanvalente/diabem"]);
    expect(diabem?.descriptionKey).toBe("projects.descriptions.diabem_pwa");

    expect(diabemApp?.title).toBe("DiaBemApp");
    expect(diabemApp?.links).toBeNull();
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

  it("uses no invented links", () => {
    const links = [...SHOWCASE, ...PROJECT_LIST].flatMap(
      (item) => item.links ?? []
    );
    expect(links.length).toBeGreaterThan(0);
    for (const { href, kind } of links) {
      if (kind === "repository") {
        expect(href).toMatch(/^https:\/\/github\.com\/ruanvalente\//);
      } else {
        expect(VERIFIED_DEMOS.has(href)).toBe(true);
      }
    }
  });
});
