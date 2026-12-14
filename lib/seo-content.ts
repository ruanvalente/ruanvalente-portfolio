import type { Language } from "@/types";

export const seoLanguages = ["en", "pt-BR"] as const;
export const seoLimits = { title: 100, description: 240, alt: 160 };
export const seoImageSize = { width: 1200, height: 630 };
export const seoImageBudget = 120_000;
export type SeoImage = { path: string; base64: string };
export type SeoCopy = {
  title: string;
  description: string;
  image: string | null;
  alt: string;
};
export type SeoContent = Record<Language, SeoCopy>;

export function isSeoImagePath(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^\/portfolio-og-[a-f0-9]{32}\.webp$/.test(value)
  );
}

export function seoComplete(copy: SeoCopy) {
  return Boolean(
    copy.title.trim() &&
    copy.description.trim() &&
    (!copy.image || copy.alt.trim())
  );
}

function parseCopy(input: unknown): SeoCopy {
  const value = input as Partial<SeoCopy> | null;
  if (
    typeof value?.title !== "string" ||
    typeof value.description !== "string" ||
    typeof value.alt !== "string" ||
    (value.image !== null && !isSeoImagePath(value.image))
  )
    throw new Error("Dados de SEO inválidos.");
  const { title, description, alt, image } = value;
  if (
    title.length > seoLimits.title ||
    description.length > seoLimits.description ||
    alt.length > seoLimits.alt
  )
    throw new Error("Limite de texto excedido.");
  return {
    title: title.trim(),
    description: description.trim(),
    image,
    alt: alt.trim(),
  };
}

export function parseSeoContent(input: unknown, draft = false): SeoContent {
  const record = input as Partial<SeoContent> | null;
  const output = {
    en: parseCopy(record?.en),
    "pt-BR": parseCopy(record?.["pt-BR"]),
  };
  if (!draft && !Object.values(output).every(seoComplete))
    throw new Error(
      "Complete o título, a descrição e o texto alternativo da imagem personalizada nos dois idiomas."
    );
  return output;
}
