import { describe, expect, it } from "vitest";

import { technologyCatalogFixture } from "@/test/fixtures/technology-catalog";
import experienceCopy from "@/content/experiences.json";
import { readPublishedProjects } from "@/lib/published-projects";
import { readPublishedTechnologies } from "@/lib/published-technologies";
import {
  availableTechnologies,
  catalogAllowsNewReferences,
  catalogIndex,
  parseTechnologyCatalog,
  technologyName,
  TechnologyCatalogError,
} from "@/lib/technology-catalog";

const sample = technologyCatalogFixture;

describe("technology catalog", () => {
  it("retains references used by the published experiences and projects", () => {
    const index = catalogIndex(readPublishedTechnologies().items);
    const tags = [
      ...experienceCopy.experiences.flatMap(({ technologies }) => technologies),
      ...readPublishedProjects().projects.flatMap(
        ({ technologies }) => technologies
      ),
    ];
    for (const tag of tags) {
      expect(index.has(tag)).toBe(true);
    }
    const localized = catalogIndex(sample().items).get("accessibility");
    expect(localized && technologyName(localized, "pt-BR")).toBe(
      "Acessibilidade Web"
    );
  });

  it("keeps archived references and excludes them from new selections", () => {
    const catalog = sample();
    const react = catalog.items.find((item) => item.id === "react")!;
    react.archived = true;
    react.name = "React editado";
    const index = catalogIndex(parseTechnologyCatalog(catalog).items);
    expect(index.get("React")?.name).toBe("React editado");
    expect(catalogAllowsNewReferences(["react"], ["React"], index)).toBe(true);
    expect(catalogAllowsNewReferences(["React"], [], index)).toBe(false);
    expect(
      catalogAllowsNewReferences(
        ["antigo fora do catálogo"],
        ["antigo fora do catálogo"],
        index
      )
    ).toBe(true);
    expect(
      catalogAllowsNewReferences(["novo fora do catálogo"], [], index)
    ).toBe(false);
    expect(
      availableTechnologies(catalog.items, ["TypeScript"]).map(({ id }) => id)
    ).not.toEqual(expect.arrayContaining(["react", "typescript"]));
  });

  it.each([
    [
      "version",
      (catalog: ReturnType<typeof sample>) =>
        Object.assign(catalog, { schemaVersion: 2 }),
    ],
    [
      "duplicate ID",
      (catalog: ReturnType<typeof sample>) =>
        catalog.items.push({ ...catalog.items[0], name: "Outra" }),
    ],
    [
      "unlisted icon",
      (catalog: ReturnType<typeof sample>) =>
        Object.assign(catalog.items[0], { icon: "<svg>" }),
    ],
    [
      "missing ref",
      (catalog: ReturnType<typeof sample>) =>
        catalog.featured.push("does-not-exist"),
    ],
    [
      "alias collision",
      (catalog: ReturnType<typeof sample>) =>
        Object.assign(catalog.items[0], { alias: catalog.items[1].id }),
    ],
    [
      "duplicate ref",
      (catalog: ReturnType<typeof sample>) =>
        catalog.categories[0].items.push(catalog.categories[0].items[0]),
    ],
    [
      "missing translation",
      (catalog: ReturnType<typeof sample>) => {
        catalog.categories[0].name.en = "";
      },
    ],
  ] as const)("rejects %s", (_name, mutate) => {
    const data = sample();
    mutate(data);
    expect(() => parseTechnologyCatalog(data)).toThrow(TechnologyCatalogError);
  });
});
