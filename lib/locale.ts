import type { Language } from "@/types";

export const LANGUAGE_HEADER = "x-portfolio-language";

export const LANGUAGE_PATHS = {
  en: "/",
  "pt-BR": "/pt-br",
} as const satisfies Record<Language, string>;

export const LANGUAGE_ALTERNATES = {
  ...LANGUAGE_PATHS,
  "x-default": LANGUAGE_PATHS.en,
};

export function getLanguage(pathname: string): Language {
  return pathname === LANGUAGE_PATHS["pt-BR"] ? "pt-BR" : "en";
}

export function getLanguageHref(language: Language, hash = "") {
  return `${LANGUAGE_PATHS[language]}${hash}`;
}

export function getSocialImagePath(language: Language) {
  return `${language === "en" ? "" : LANGUAGE_PATHS[language]}/opengraph-image`;
}
