import rawCatalog from "@/content/technologies.json";
import {
  catalogIndex,
  parseTechnologyCatalog,
  technologyName,
} from "@/lib/technology-catalog";
import type { Language } from "@/types";

const catalog = parseTechnologyCatalog(rawCatalog);
const index = catalogIndex(catalog.items);

export function readPublishedTechnologies() {
  return catalog;
}

export function readTechnologyName(ref: string, lang: Language) {
  const item = index.get(ref);
  return item ? technologyName(item, lang) : ref;
}
