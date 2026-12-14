import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { ProjectsSection } from "@/components/shared/projects-section";
import { displayedProjects } from "@/lib/project-catalog";
import { projectCatalogFixture } from "@/test/fixtures/project-catalog";
import { LanguageProvider } from "@/context/language-context";
import { createTranslator, hasTranslation } from "@/lib/i18n";
import type { Language } from "@/types";

const catalog = projectCatalogFixture();
const { regular } = displayedProjects(catalog);

function renderProjects(lang: Language = "en") {
  render(
    <LanguageProvider initialLanguage={lang}>
      <ProjectsSection
        t={createTranslator(lang)}
        lang={lang}
        catalog={catalog}
      />
    </LanguageProvider>
  );
}

describe("ProjectsSection", () => {
  it.each([
    ["en", "Project Catalog", "All"],
    ["pt-BR", "Catálogo de projetos", "Todos"],
  ] as const)(
    "renders and filters the project catalog in %s",
    async (lang, title, all) => {
      const user = userEvent.setup();
      renderProjects(lang);

      expect(screen.getByRole("heading", { name: title })).toBeInTheDocument();
      expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(
        regular.length
      );
      expect(
        screen.queryByRole("button", { name: /IA e agentes|AI & Agents/ })
      ).not.toBeInTheDocument();

      const mobile = screen.getByRole("button", { name: "Mobile" });
      await user.click(mobile);
      expect(mobile).toHaveAttribute("aria-pressed", "true");
      expect(
        screen.queryByRole("heading", { name: "Book Challenge" })
      ).not.toBeInTheDocument();
      expect(
        screen.getByRole("link", { name: "Ninho Mobile" })
      ).toHaveAttribute("href", "#showcase-ninho");

      await user.click(screen.getByRole("button", { name: all }));
      expect(
        screen.getByRole("heading", { name: "Book Challenge" })
      ).toBeInTheDocument();
    }
  );

  it.each(["en", "pt-BR"] as const)(
    "distinguishes repositories and demos in %s",
    (lang) => {
      renderProjects(lang);
      const t = createTranslator(lang);
      for (const project of regular) {
        for (const link of project.links) {
          expect(
            screen.getByRole("link", {
              name: `${project.translations[lang].title} — ${t(`projects.link.${link.kind}`)}`,
            })
          ).toHaveAttribute("href", link.href);
        }
      }
      for (const project of catalog.projects) {
        expect(project.translations[lang].description).toBeTruthy();
        expect(hasTranslation(lang, `projects.filter.${project.domain}`)).toBe(
          true
        );
      }
    }
  );
});
