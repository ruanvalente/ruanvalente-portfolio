import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SkillsSection } from "@/components/shared/skills-section";
import { catalogIndex, technologyName } from "@/lib/technology-catalog";
import { readPublishedTechnologies } from "@/lib/published-technologies";
import { createTranslator } from "@/lib/i18n";
import { technologyCatalogFixture } from "@/test/fixtures/technology-catalog";

describe("skills inventory", () => {
  it.each(["en", "pt-BR"] as const)(
    "follows published categories and their items in %s",
    (lang) => {
      const catalog = readPublishedTechnologies();
      const index = catalogIndex(catalog.items);
      render(<SkillsSection t={createTranslator(lang)} lang={lang} />);
      const cards = screen.queryAllByRole("article");
      expect(cards).toHaveLength(catalog.categories.length);
      for (const [position, category] of catalog.categories.entries()) {
        const card = within(cards[position]);
        expect(
          card.getByRole("heading", { name: category.name[lang] })
        ).toBeVisible();
        expect(
          card.queryAllByRole("listitem").map((item) => item.textContent)
        ).toEqual(
          category.items.map((id) => technologyName(index.get(id)!, lang))
        );
      }
    }
  );

  it("honors a newly created category, localized label, and icon-free features", () => {
    const catalog = technologyCatalogFixture();
    catalog.categories.unshift({
      id: "qa",
      name: { en: "New group", "pt-BR": "Novo grupo" },
      description: { en: "Summary", "pt-BR": "Resumo" },
      items: ["accessibility"],
    });
    catalog.featured = ["agile", "react"];
    const { container } = render(
      <SkillsSection
        t={createTranslator("pt-BR")}
        lang="pt-BR"
        catalog={catalog}
      />
    );
    expect(
      within(screen.getAllByRole("article")[0]).getByText("Acessibilidade Web")
    ).toBeVisible();
    expect(
      container.querySelectorAll("[data-ui='skills-matrix'] article").length
    ).toBe(2);
    expect(screen.getByRole("heading", { name: "Novo grupo" })).toBeVisible();
    expect(screen.getAllByText("Desenvolvimento Ágil")).toHaveLength(2);
    expect(container.querySelectorAll("svg[aria-hidden=true]")).toHaveLength(1);
  });
});
