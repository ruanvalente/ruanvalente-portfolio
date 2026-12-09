import { TRANSLATIONS } from "@/constants/translations";
import type { Language } from "@/types";

export const LANGUAGE_COOKIE = "language";

export function getLanguage(cookie?: string): Language {
  return cookie === "pt-BR" ? "pt-BR" : "en";
}

export function translate(lang: Language, key: string): string {
  return (
    TRANSLATIONS[lang][key as keyof (typeof TRANSLATIONS)[typeof lang]] || key
  );
}

export function hasTranslation(lang: Language, key: string): boolean {
  return Object.hasOwn(TRANSLATIONS[lang], key);
}

// Convention: client components read `t` via useLanguage()
// (@/context/language-context); server components receive `t` as a prop
// only for their own strings and never pass it through.
// See "Conventions" in README.md.
export type Translator = (key: string) => string;

export function createTranslator(lang: Language): Translator {
  return (key: string) => translate(lang, key);
}
