import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";

import { MarqueeSection } from "@/components/shared/marquee-section";
import { readPublishedTechnologies } from "@/lib/published-technologies";
import { catalogIndex, technologyName } from "@/lib/technology-catalog";
import { createTranslator } from "@/lib/i18n";
import { technologyCatalogFixture } from "@/test/fixtures/technology-catalog";

it.each([
  ["en", "Technologies I work with"],
  ["pt-BR", "Tecnologias com as quais trabalho"],
] as const)("renders the published feature order in %s", (language, label) => {
  const source = readPublishedTechnologies();
  const index = catalogIndex(source.items);
  render(<MarqueeSection t={createTranslator(language)} lang={language} />);
  const section = screen.getByRole("region", { name: label });
  const list = within(section).getByRole("list");
  const names = within(list)
    .queryAllByRole("listitem")
    .map((item) => item.textContent);
  expect(names).toEqual(
    source.featured.map((id) => technologyName(index.get(id)!, language))
  );
});

it("renders a reordered subset, including a new item with no icon", () => {
  const catalog = technologyCatalogFixture();
  catalog.items.push({
    id: "custom",
    name: "Ferramenta sintética",
    icon: null,
    archived: false,
  });
  catalog.featured = ["custom", "typescript"];
  render(
    <MarqueeSection
      t={createTranslator("pt-BR")}
      lang="pt-BR"
      catalog={catalog}
    />
  );
  expect(
    screen.getAllByRole("listitem").map((item) => item.textContent)
  ).toEqual(["Ferramenta sintética", "TypeScript"]);
});
