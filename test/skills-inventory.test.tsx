import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SkillsSection } from "@/components/shared/skills-section";
import { SKILL_CATEGORIES, TECH_BADGE } from "@/constants/config";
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

describe("skills inventory", () => {
  it("uses unique domains and skills", () => {
    expect(new Set(SKILL_CATEGORIES.map(({ key }) => key)).size).toBe(8);
    const items = SKILL_CATEGORIES.flatMap((category) => category.items);
    expect(new Set(items).size).toBe(items.length);
  });

  it("keeps the 9-item daily stack", () => {
    expect(TECH_BADGE.map((badge) => badge.name)).toEqual(EXPECTED_STACK);
  });

  it.each(["en", "pt-BR"] as const)(
    "renders every skill item in %s",
    (lang) => {
      const t = createTranslator(lang);
      render(<SkillsSection t={t} />);

      for (const category of SKILL_CATEGORIES) {
        for (const item of category.items) {
          expect(screen.getAllByText(t(item)).length).toBeGreaterThanOrEqual(1);
        }
      }
      for (const name of EXPECTED_STACK) {
        expect(screen.getAllByText(name).length).toBeGreaterThanOrEqual(1);
      }
    }
  );
});
