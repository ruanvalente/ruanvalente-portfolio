import type { Language } from "@/types";

export const TECHNOLOGY_ICONS = [
  "HTML5",
  "CSS3",
  "JavaScript",
  "TypeScript",
  "React",
  "Next.js",
  "Vue.js",
  "Angular",
  "Node.js",
] as const;

export type TechnologyIcon = (typeof TECHNOLOGY_ICONS)[number];
export type Technology = {
  id: string;
  name: string;
  ptBr?: string;
  alias?: string;
  icon: TechnologyIcon | null;
  archived: boolean;
};
type Localized = Record<Language, string>;
export type TechnologyGroup = {
  id: string;
  name: Localized;
  description: Localized;
  items: string[];
};
export type TechnologyCatalog = {
  schemaVersion: 1;
  items: Technology[];
  categories: TechnologyGroup[];
  featured: string[];
};

export class TechnologyCatalogError extends Error {}

function record(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new TechnologyCatalogError("Dados do catálogo inválidos.");
  return value as Record<string, unknown>;
}

function text(value: unknown, max = 80) {
  if (typeof value !== "string" || !value.trim() || value.length > max)
    throw new TechnologyCatalogError("Preencha os textos dentro do limite.");
  return value.trim();
}

function array(value: unknown, max: number) {
  if (!Array.isArray(value) || value.length > max)
    throw new TechnologyCatalogError("A lista excedeu o limite ou é inválida.");
  return value as unknown[];
}

function id(value: unknown) {
  const slug = text(value, 64);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))
    throw new TechnologyCatalogError("Identificador de tecnologia inválido.");
  return slug;
}

function localized(input: unknown, max: number) {
  const value = record(input);
  return { en: text(value.en, max), "pt-BR": text(value["pt-BR"], max) };
}

function icon(value: unknown): TechnologyIcon | null {
  if (value === null) return null;
  const choice = TECHNOLOGY_ICONS.find((name) => name === value);
  if (!choice) throw new TechnologyCatalogError("Escolha um ícone da lista.");
  return choice;
}

function parseTechnology(input: unknown): Technology {
  const value = record(input);
  if (typeof value.archived !== "boolean")
    throw new TechnologyCatalogError("Status da tecnologia inválido.");
  return {
    id: id(value.id),
    name: text(value.name),
    ...(value.ptBr === undefined ? {} : { ptBr: text(value.ptBr) }),
    ...(value.alias === undefined ? {} : { alias: text(value.alias, 120) }),
    icon: icon(value.icon),
    archived: value.archived,
  };
}

function unique(values: string[]) {
  if (new Set(values).size !== values.length)
    throw new TechnologyCatalogError("Há identificadores ou itens repetidos.");
}

function references(input: unknown, known: Set<string>, max: number) {
  const ids = array(input, max).map(id);
  unique(ids);
  if (ids.some((value) => !known.has(value)))
    throw new TechnologyCatalogError("Uma lista aponta para item inexistente.");
  return ids;
}

function category(input: unknown, known: Set<string>): TechnologyGroup {
  const value = record(input);
  return {
    id: id(value.id),
    name: localized(value.name, 80),
    description: localized(value.description, 320),
    items: references(value.items, known, 40),
  };
}

export function parseTechnologyCatalog(input: unknown): TechnologyCatalog {
  const value = record(input);
  if (value.schemaVersion !== 1)
    throw new TechnologyCatalogError("Versão do catálogo inválida.");
  const items = array(value.items, 200).map(parseTechnology);
  const ids = items.map((item) => item.id);
  unique(ids);
  unique(
    items.map(
      ({ name, ptBr }) =>
        `${name.toLocaleLowerCase("en")}:\0${(ptBr ?? name).toLocaleLowerCase("pt-BR")}`
    )
  );
  // Legacy aliases and stable IDs share a lookup; they cannot resolve ambiguously.
  const lookup = new Map(ids.map((value) => [value, value]));
  for (const { id, alias } of items) {
    if (!alias) continue;
    const existing = lookup.get(alias);
    if (existing && existing !== id)
      throw new TechnologyCatalogError("Uma referência legada está duplicada.");
    lookup.set(alias, id);
  }
  const known = new Set(ids);
  const categories = array(value.categories, 32).map((entry) =>
    category(entry, known)
  );
  unique(categories.map((entry) => entry.id));
  return {
    schemaVersion: 1,
    items,
    categories,
    featured: references(value.featured, known, 24),
  };
}

export function catalogIndex(items: Technology[]) {
  const index = new Map<string, Technology>();
  for (const item of items) {
    index.set(item.id, item);
    if (item.alias) index.set(item.alias, item);
  }
  return index;
}

export function technologyName(item: Technology, lang: Language) {
  return lang === "pt-BR" ? (item.ptBr ?? item.name) : item.name;
}

export function availableTechnologies(items: Technology[], selected: string[]) {
  const index = catalogIndex(items);
  const chosen = new Set(selected.map((ref) => index.get(ref)?.id ?? ref));
  return items.filter(({ archived, id }) => !archived && !chosen.has(id));
}

export function catalogAllowsNewReferences(
  refs: string[],
  previous: string[],
  index: Map<string, Technology>
) {
  const alreadyUsed = new Set(previous.map((ref) => index.get(ref)?.id ?? ref));
  return refs.every((ref) => {
    const item = index.get(ref);
    return alreadyUsed.has(item?.id ?? ref) || Boolean(item && !item.archived);
  });
}
