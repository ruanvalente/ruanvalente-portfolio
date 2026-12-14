import type { Metadata } from "next";
import type { Language } from "@/types";
import content from "@/content/seo.json";
import { LANGUAGE_PATHS } from "@/lib/locale";
import { parseSeoContent, seoImageSize } from "@/lib/seo-content";

import { SITE_NAME } from "@/lib/site";

const published = parseSeoContent(content);
export function readPublishedSeo() {
  return published;
}

export function getPublishedSeoImages(lang: Language) {
  const { image, alt } = published[lang];
  return image
    ? [{ url: image, alt, type: "image/webp", ...seoImageSize }]
    : undefined;
}

export function getPublishedOpenGraph(lang: Language): Metadata["openGraph"] {
  const { title, description } = published[lang];
  const images = getPublishedSeoImages(lang);
  return {
    type: "website",
    locale: lang === "pt-BR" ? "pt_BR" : "en_US",
    url: LANGUAGE_PATHS[lang],
    title,
    description,
    siteName: SITE_NAME,
    ...(images && { images }),
  };
}

export function getHomeSeoMetadata(lang: Language): Metadata {
  // Next applies the inherited image file unless the page declares its own image.
  return published[lang].image
    ? { openGraph: getPublishedOpenGraph(lang) }
    : {};
}
