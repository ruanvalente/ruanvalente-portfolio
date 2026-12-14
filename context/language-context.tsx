"use client";

import { createContext, useContext, type ReactNode } from "react";

import { createTranslator, type Translator } from "@/lib/i18n";
import type { Language } from "@/types";

type LanguageContextType = {
  language: Language;
  t: Translator;
};

const LanguageContext = createContext<LanguageContextType | undefined>(
  undefined
);

export function LanguageProvider({
  children,
  initialLanguage,
  previewStrings,
}: {
  children: ReactNode;
  initialLanguage: Language;
  previewStrings?: Readonly<Record<string, string>>;
}) {
  const translate = createTranslator(initialLanguage);
  return (
    <LanguageContext.Provider
      value={{
        language: initialLanguage,
        t: previewStrings
          ? (key) => previewStrings[key] ?? translate(key)
          : translate,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}
