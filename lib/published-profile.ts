import source from "@/content/profile.json";
import type { Language } from "@/types";

import { parseProfileContent } from "./profile-content";

const published = parseProfileContent(source);

export function readPublishedProfile() {
  return published;
}

export function profileForLanguage(lang: Language) {
  return { portrait: published.portrait, copy: published.translations[lang] };
}
