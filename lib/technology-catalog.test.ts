import { describe, expect, it } from "vitest";

import experienceCopy from "@/content/experiences.json";
import { PROJECT_LIST, SHOWCASE } from "@/constants/config";
import { readPublishedTechnologies } from "@/lib/published-technologies";
import {
  availableTechnologies,
  catalogAllowsNewReferences,
  catalogIndex,
  parseTechnologyCatalog,
  technologyName,
  TechnologyCatalogError,
} from "@/lib/technology-catalog";

const sample = () => structuredClone(readPublishedTechnologies());

describe("technology catalog", () => {
  it("resolves all existing tags without changing public technical names", () => {
    const index = catalogIndex(sample().items);
    const tags = [
      ...experienceCopy.experiences.flatMap(({ technologies }) => technologies),
      ...[...PROJECT_LIST, ...SHOWCASE].flatMap(({ tags }) => tags),
    ];
    for (const tag of tags) {
      const item = index.get(tag);
      expect(item?.name).toBe(tag);
      expect(item && technologyName(item, "pt-BR")).toBe(tag);
    }
    const rest = index.get("skills.item.rest-apis");
    expect(rest && technologyName(rest, "pt-BR")).toBe("APIs REST");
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
