import content from "@/content/experiences.json";
import type { Language } from "@/types";

type Period = { start: string; end: string | null };
type Translation = { title: string; description: string };

const monthPattern = /^[1-9]\d{3}-(0[1-9]|1[0-2])$/;
const idPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const months: Record<Language, readonly string[]> = {
  en: [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ],
  "pt-BR": [
    "Jan",
    "Fev",
    "Mar",
    "Abr",
    "Mai",
    "Jun",
    "Jul",
    "Ago",
    "Set",
    "Out",
    "Nov",
    "Dez",
  ],
};

function invalid(path: string, message: string): never {
  throw new Error(`Invalid experience content at ${path}: ${message}`);
}

function object(value: unknown, path: string) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    invalid(path, "expected an object");
  }
  return value as Record<string, unknown>;
}

function text(value: unknown, path: string): string {
  if (typeof value !== "string" || !value.trim()) {
    invalid(path, "expected non-empty text");
  }
  return value;
}

function month(value: unknown, path: string): string {
  if (typeof value !== "string" || !monthPattern.test(value)) {
    invalid(path, "expected a month in YYYY-MM format");
  }
  return value;
}

function readPeriod(value: unknown, path: string): Period {
  const period = object(value, path);
  const start = month(period.start, `${path}.start`);
  const end = period.end === null ? null : month(period.end, `${path}.end`);
  if (end !== null && end < start) {
    invalid(`${path}.end`, "must be on or after the start month");
  }
  return { start, end };
}

function localized<T>(
  value: unknown,
  path: string,
  read: (value: unknown, path: string) => T
): Record<Language, T> {
  const translations = object(value, path);
  return {
    en: read(translations.en, `${path}.en`),
    "pt-BR": read(translations["pt-BR"], `${path}.pt-BR`),
  };
}

function readLocalizedText(value: unknown, path: string, draft: boolean) {
  if (!draft) return text(value, path);
  if (value === undefined) return "";
  if (typeof value !== "string") invalid(path, "expected text");
  return value;
}

function readTranslation(
  value: unknown,
  path: string,
  draft: boolean
): Translation {
  const translation = draft && value === undefined ? {} : object(value, path);
  return {
    title: readLocalizedText(translation.title, `${path}.title`, draft),
    description: readLocalizedText(
      translation.description,
      `${path}.description`,
      draft
    ),
  };
}

function readPreviousRole(value: unknown, path: string, draft: boolean) {
  if (value === undefined) return undefined;
  const role = object(value, path);
  const period = readPeriod(role.period, `${path}.period`);
  if (period.end === null) {
    invalid(`${path}.period.end`, "a previous role needs an end month");
  }
  return {
    period,
    title: localized(role.title, `${path}.title`, (value, path) =>
      readLocalizedText(value, path, draft)
    ),
  };
}

function parseExperiences(value: unknown, draft: boolean) {
  const root = object(value, "root");
  if (root.schemaVersion !== 1) {
    invalid("schemaVersion", "expected version 1");
  }
  if (
    !Array.isArray(root.experiences) ||
    (!draft && root.experiences.length === 0)
  ) {
    invalid("experiences", "expected a non-empty array");
  }

  const ids = new Set<string>();
  return root.experiences.map((entry: unknown, index) => {
    const item = object(entry, `experiences[${index}]`);
    const id = text(item.id, `experiences[${index}].id`);
    if (!idPattern.test(id) || ids.has(id)) {
      invalid(
        `experiences[${index}].id`,
        `expected a unique, stable slug; got "${id}"`
      );
    }
    ids.add(id);
    const path = `experiences.${id}`;
    if (!Array.isArray(item.technologies)) {
      invalid(`${path}.technologies`, "expected a list of technology names");
    }
    return {
      id,
      company: text(item.company, `${path}.company`),
      period: readPeriod(item.period, `${path}.period`),
      technologies: item.technologies.map(
        (technology: unknown, index: number) =>
          text(technology, `${path}.technologies[${index}]`)
      ),
      translations: localized(
        item.translations,
        `${path}.translations`,
        (value, path) => readTranslation(value, path, draft)
      ),
      previousRole: readPreviousRole(
        item.previousRole,
        `${path}.previousRole`,
        draft
      ),
    };
  });
}

export function parseExperienceContent(value: unknown) {
  return parseExperiences(value, false);
}

export function parseExperienceDraft(value: unknown) {
  return {
    schemaVersion: 1 as const,
    experiences: parseExperiences(value, true),
  };
}

export type ExperienceDraftContent = ReturnType<typeof parseExperienceDraft>;

const experiences = parseExperienceContent(content);

export function publishedExperienceDraft(): ExperienceDraftContent {
  return { schemaVersion: 1, experiences };
}

function formatPeriod({ start, end }: Period, lang: Language) {
  function formatMonth(value: string) {
    return `${months[lang][Number(value.slice(5)) - 1]} ${value.slice(0, 4)}`;
  }
  return end === null
    ? `${formatMonth(start)} — ${lang === "en" ? "Present" : "Atual"}`
    : `${formatMonth(start)} - ${formatMonth(end)}`;
}

export function readExperiences(lang: Language) {
  return experiences.map(
    ({ id, company, period, technologies, translations, previousRole }) => ({
      id,
      company,
      period: formatPeriod(period, lang),
      technologies,
      ...translations[lang],
      isCurrent: period.end === null,
      previousRole: previousRole && {
        title: previousRole.title[lang],
        period: formatPeriod(previousRole.period, lang),
      },
    })
  );
}
