import { describe, expect, it } from "vitest";

import { TRANSLATIONS } from "@/constants/translations";
import { createTranslator } from "@/lib/i18n";

const TITLE_PREFIXES = [
  "skills",
  "about",
  "about.focus",
  "experience",
  "showcase",
  "projects",
  "challenges",
  "contact",
] as const;

const EXPECTED_TITLES: Record<string, { en: string; pt: string }> = {
  skills: {
    en: "Skills for product teams",
    pt: "Habilidades para times de produto",
  },
  about: {
    en: "The engineer behind the work",
    pt: "O engenheiro por trás do trabalho",
  },
  "about.focus": { en: "My Focus & Principles", pt: "Meu Foco & Princípios" },
  experience: {
    en: "Frontend engineering experience",
    pt: "Experiência frontend em design systems",
  },
  showcase: { en: "Featured builds", pt: "Projetos em destaque" },
  projects: { en: "Featured Projects", pt: "Projetos em Destaque" },
  challenges: {
    en: "Technical challenges solved",
    pt: "Desafios técnicos resolvidos",
  },
  contact: {
    en: "Contact to build frontend products",
    pt: "Vamos construir projetos frontend",
  },
};

describe("issue #27 section titles", () => {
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

  it("rebuilds the prototype CTA title from its two segments", () => {
    const en = createTranslator("en");
    const pt = createTranslator("pt-BR");
    expect(`${en("cta.titleSans")} ${en("cta.titleSerif")}`).toBe(
      "Let's build something amazing together"
    );
    expect(`${pt("cta.titleSans")} ${pt("cta.titleSerif")}`).toBe(
      "Vamos construir algo incrível juntos"
    );
  });

  it("removes the old single-string *.title keys", () => {
    for (const prefix of [...TITLE_PREFIXES, "cta"]) {
      expect(`${prefix}.title` in TRANSLATIONS.en).toBe(false);
      expect(`${prefix}.title` in TRANSLATIONS["pt-BR"]).toBe(false);
    }
  });
});
