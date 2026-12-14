import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";

import Home from "@/app/page";
import PortugueseHome from "@/app/pt-br/page";
import { LanguageProvider } from "@/context/language-context";
import { ThemeProvider } from "@/context/theme-context";
import type { Language } from "@/types";

const cases = [
  ["en", "Technologies I work with", "View Projects", "Get in touch"],
  [
    "pt-BR",
    "Tecnologias com as quais trabalho",
    "Ver Projetos",
    "Entre em contato",
  ],
] satisfies [Language, string, string, string][];

it.each(cases)(
  "renders the complete home page in order in %s",
  (language, marqueeLabel, projectsLink, contactLink) => {
    const markup = renderToStaticMarkup(
      <ThemeProvider initialTheme="system">
        <LanguageProvider initialLanguage={language}>
          {language === "en" ? <Home /> : <PortugueseHome />}
        </LanguageProvider>
      </ThemeProvider>
    );
    const document = new DOMParser().parseFromString(markup, "text/html");
    const main = document.querySelector("main#main");

    const sections = main?.querySelectorAll(
      ":scope > section, :scope > [data-scroll-reveal] > section, :scope > [data-home-hero] > section"
    );
    expect(
      Array.from(sections ?? [], (section) => section.id || section.ariaLabel)
    ).toEqual([
      "hero",
      marqueeLabel,
      "showcase",
      "projects",
      "about",
      "experience",
      "skills",
      "principles",
      "cta",
      "contact",
    ]);
    const hero = main?.querySelector("#hero");
    expect(hero?.querySelector('a[href="#projects"]')?.textContent).toBe(
      projectsLink
    );
    expect(hero?.querySelector('a[href="#contact"]')?.textContent).toBe(
      contactLink
    );
  }
);
