import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SkillsSection } from "@/components/shared/skills-section";
import { SKILL_CATEGORIES, TECH_BADGE } from "@/constants/config";
import { createTranslator } from "@/lib/i18n";

const EXPECTED_CATEGORIES: { key: string; items: string[] }[] = [
  {
    key: "skills.frontend",
    items: [
      "HTML5",
      "CSS3",
      "JavaScript",
      "TypeScript",
      "Responsive Design",
      "Accessibility",
    ],
  },
  {
    key: "skills.frameworks",
    items: ["React", "Next.js", "Vue.js", "Angular", "Quasar"],
  },
  {
    key: "skills.ai",
    items: [
      "LLM Integration",
      "AI Agents",
      "Prompt Engineering",
      "RAG",
      "MCP",
      "Ollama",
    ],
  },
  {
    key: "skills.design",
    items: [
      "UI/UX",
      "Design Systems",
      "Design Tokens",
      "Component Architecture",
      "Product Thinking",
      "User-Centered Development",
      "Figma",
    ],
  },
  {
    key: "skills.tools",
    items: ["Git", "Vite", "Webpack", "Jest", "Testing Library", "Docker"],
  },
  {
    key: "skills.other",
    items: ["Performance", "SEO", "Clean Code", "Agile (Scrum/Kanban)"],
  },
];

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

describe("AC-08 skills inventory", () => {
  it("keeps all 6 categories with every old-portfolio item", () => {
    expect(SKILL_CATEGORIES).toEqual(EXPECTED_CATEGORIES);
    expect(SKILL_CATEGORIES.flatMap((category) => category.items)).toHaveLength(
      34
    );
  });

  it("keeps the 9-item daily stack", () => {
    expect(TECH_BADGE.map((badge) => badge.name)).toEqual(EXPECTED_STACK);
  });

  it.each(["en", "pt-BR"] as const)(
    "renders every skill item in %s",
    (lang) => {
      const t = createTranslator(lang);
      render(<SkillsSection t={t} />);

      for (const category of EXPECTED_CATEGORIES) {
        for (const item of category.items) {
          expect(screen.getAllByText(item).length).toBeGreaterThanOrEqual(1);
        }
      }
      for (const name of EXPECTED_STACK) {
        expect(screen.getAllByText(name).length).toBeGreaterThanOrEqual(1);
      }
    }
  );
});
