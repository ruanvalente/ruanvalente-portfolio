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
}: {
  children: ReactNode;
  initialLanguage: Language;
}) {
  return (
    <LanguageContext.Provider
      value={{
        language: initialLanguage,
        t: createTranslator(initialLanguage),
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
