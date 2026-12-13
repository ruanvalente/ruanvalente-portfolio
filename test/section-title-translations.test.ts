import { describe, expect, it } from "vitest";

import { TRANSLATIONS } from "@/constants/translations";
import { createTranslator } from "@/lib/i18n";
import { profileForLanguage } from "@/lib/published-profile";

const TITLE_PREFIXES = [
  "skills",
  "about.focus",
  "experience",
  "showcase",
  "projects",
  "contact",
] as const;

const EXPECTED_TITLES: Record<string, { en: string; pt: string }> = {
  skills: {
    en: "Skills for product teams",
    pt: "Habilidades para times de produto",
  },
  "about.focus": { en: "My Focus & Principles", pt: "Meu Foco & Princípios" },
  experience: {
    en: "Software Engineering Experience",
    pt: "Experiência em Engenharia de Software",
  },
  showcase: { en: "Featured builds", pt: "Projetos em destaque" },
  projects: { en: "Project Catalog", pt: "Catálogo de projetos" },
  contact: {
    en: "Let’s build meaningful software together",
    pt: "Vamos construir soluções de software juntos",
  },
};

describe("section titles", () => {
  it.each(TITLE_PREFIXES)(
    "splits the %s title into sans + serif segments that rebuild the full title",
    (prefix) => {
      const expected = EXPECTED_TITLES[prefix];
      const en = createTranslator("en");
      const pt = createTranslator("pt-BR");
      expect(`${en(`${prefix}.titleSans`)} ${en(`${prefix}.titleSerif`)}`).toBe(
        expected.en
      );
      expect(`${pt(`${prefix}.titleSans`)} ${pt(`${prefix}.titleSerif`)}`).toBe(
        expected.pt
      );
    }
  );

  it("rebuilds the localized About heading from profile content", () => {
    const { copy: en } = profileForLanguage("en");
    const { copy: pt } = profileForLanguage("pt-BR");
    expect(`${en.aboutTitle} ${en.aboutEmphasis}`).toBe(
      "The engineer behind the work"
    );
    expect(`${pt.aboutTitle} ${pt.aboutEmphasis}`).toBe(
      "O engenheiro por trás do trabalho"
    );
  });

  it("rebuilds the prototype CTA title from its two segments", () => {
    const en = createTranslator("en");
    const pt = createTranslator("pt-BR");
    expect(`${en("cta.titleSans")} ${en("cta.titleSerif")}`).toBe(
      "Have a software project in mind?"
    );
    expect(`${pt("cta.titleSans")} ${pt("cta.titleSerif")}`).toBe(
      "Tem um projeto de software em mente?"
    );
  });

  it("removes the old single-string *.title keys", () => {
    for (const prefix of [...TITLE_PREFIXES, "about", "cta"]) {
      expect(`${prefix}.title` in TRANSLATIONS.en).toBe(false);
      expect(`${prefix}.title` in TRANSLATIONS["pt-BR"]).toBe(false);
    }
  });
});
