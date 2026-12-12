import type { MetadataRoute } from "next";

import { LANGUAGE_ALTERNATES, LANGUAGE_PATHS } from "@/lib/locale";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const absolute = (path: string) => new URL(path, SITE_URL).href;
  const languages = Object.fromEntries(
    Object.entries(LANGUAGE_ALTERNATES).map(([locale, path]) => [
      locale,
      absolute(path),
    ])
  );

  return Object.values(LANGUAGE_PATHS).map((path) => ({
    url: absolute(path),
    alternates: { languages },
  }));
}
