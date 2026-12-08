import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ProjectsSection } from "@/components/shared/projects-section";
import { repoName } from "@/components/shared/showcase-card";
import { PROJECT_LIST } from "@/constants/config";
import { createTranslator } from "@/lib/i18n";
import type { Language } from "@/types";

function renderProjects(lang: Language = "en") {
  return render(<ProjectsSection t={createTranslator(lang)} />);
}

describe("ProjectsSection", () => {
  it("renders the section title", () => {
    renderProjects();
    expect(
      screen.getByRole("heading", { name: "Featured Projects" })
    ).toBeInTheDocument();
  });

  it("renders every curated project exactly once, without tabs", () => {
    renderProjects();
    expect(screen.queryByRole("tab")).not.toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(
      PROJECT_LIST.length
    );
    for (const project of PROJECT_LIST) {
      expect(
        screen.getByRole("heading", { name: project.title })
      ).toBeInTheDocument();
    }
  });

  it("links every project to its real repository", () => {
    renderProjects();
    const links = screen.getAllByRole("link", { name: /— / });
    expect(links).toHaveLength(PROJECT_LIST.length);
    for (const project of PROJECT_LIST) {
      expect(
        screen.getByRole("link", {
          name: `${project.title} — ${repoName(project.links[0].href)}`,
        })
      ).toHaveAttribute("href", project.links[0].href);
    }
  });

  it("renders the view-more link", () => {
    renderProjects();
    expect(
      screen.getByRole("link", { name: "View more on GitHub" })
    ).toHaveAttribute("href", "https://github.com/ruanvalente");
  });

  it("translates the view links in pt-BR", () => {
    renderProjects("pt-BR");
    expect(screen.getAllByText("Ver Projeto")).toHaveLength(
      PROJECT_LIST.length
    );
    expect(screen.getAllByRole("link", { name: / — / })).toHaveLength(
      PROJECT_LIST.length
    );
    expect(
      screen.getByRole("link", { name: "Ver mais no GitHub" })
    ).toBeInTheDocument();
  });
});
