import content from "@/content/experiences.json";
import { readTechnologyName } from "@/lib/published-technologies";
import type { Language } from "@/types";

import {
  formatExperiencePeriod,
  isExperienceMonth,
  type Period,
} from "./experience-period";

type Translation = { title: string; description: string };

const idPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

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
  if (!isExperienceMonth(value)) {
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

function readHidden(value: unknown, path: string, draft: boolean) {
  if (value === undefined) return undefined;
  if (!draft || typeof value !== "boolean") {
    invalid(path, "visibility belongs only to drafts and must be boolean");
  }
  return value || undefined;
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
      hidden: readHidden(item.hidden, `${path}.hidden`, draft),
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

export function readExperiences(lang: Language, entries = experiences) {
  return entries.map(
    ({ id, company, period, technologies, translations, previousRole }) => ({
      id,
      company,
      period: formatExperiencePeriod(period, lang),
      technologies: technologies.map((ref) => readTechnologyName(ref, lang)),
      ...translations[lang],
      isCurrent: period.end === null,
      previousRole: previousRole && {
        title: previousRole.title[lang],
        period: formatExperiencePeriod(previousRole.period, lang),
      },
    })
  );
}
