import type { Language } from "@/types";

export const getResumePath = (locale: Language): string =>
  locale === "pt-BR" ? "/ruanvalente-resume.pdf" : "/ruanvalente-resume-en.pdf";
