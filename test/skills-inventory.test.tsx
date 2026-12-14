import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SkillsSection } from "@/components/shared/skills-section";
import { catalogIndex, technologyName } from "@/lib/technology-catalog";
import { readPublishedTechnologies } from "@/lib/published-technologies";
import { createTranslator } from "@/lib/i18n";

const EXPECTED_STACK = [
  "HTML5",
  "CSS3",
  "JavaScript",
  "TypeScript",
  "React",
  "Next.js",
  "Vue.js",
  "Angular",
  "Node.js",
];

const catalog = readPublishedTechnologies();
const index = catalogIndex(catalog.items);

describe("skills inventory", () => {
  it("uses unique domains and skills", () => {
    expect(new Set(catalog.categories.map(({ id }) => id)).size).toBe(8);
    const items = catalog.categories.flatMap((category) => category.items);
    expect(new Set(items).size).toBe(items.length);
  });

  it("keeps the 9-item daily stack", () => {
    expect(catalog.featured.map((id) => index.get(id)?.name)).toEqual(
      EXPECTED_STACK
    );
  });

  it.each(["en", "pt-BR"] as const)(
    "renders every skill item in %s",
    (lang) => {
      const t = createTranslator(lang);
      render(<SkillsSection t={t} lang={lang} />);

      for (const category of catalog.categories) {
        for (const item of category.items) {
          expect(
            screen.getAllByText(technologyName(index.get(item)!, lang)).length
          ).toBeGreaterThanOrEqual(1);
        }
      }
      for (const name of EXPECTED_STACK) {
        expect(screen.getAllByText(name).length).toBeGreaterThanOrEqual(1);
      }
    }
  );
});
