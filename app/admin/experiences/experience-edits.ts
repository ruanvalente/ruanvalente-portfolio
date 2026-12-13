import { isExperienceMonth } from "@/lib/experience-period";
import type { ExperienceDraftContent } from "@/lib/experiences";
import type { Language } from "@/types";

export type ExperienceEntry = ExperienceDraftContent["experiences"][number];
export type Direction = -1 | 1;

type SharedField = "company" | "start" | "end";
export type ExperienceErrors = Partial<Record<SharedField, string>>;

export function newExperience(id: string): ExperienceEntry {
  return {
    id,
    company: "",
    period: { start: "", end: null },
    technologies: [],
    translations: {
      en: { title: "", description: "" },
      "pt-BR": { title: "", description: "" },
    },
    hidden: undefined,
    previousRole: undefined,
  };
}

export function translationComplete(
  entry: ExperienceEntry,
  language: Language
) {
  const { title, description } = entry.translations[language];
  const previousTitle = entry.previousRole?.title[language];
  return Boolean(
    title.trim() &&
    description.trim() &&
    (previousTitle === undefined || previousTitle.trim())
  );
}

function endMonthError({ start, end }: ExperienceEntry["period"]) {
  if (end === null) return;
  if (!isExperienceMonth(end)) return "Use o formato AAAA-MM.";
  if (isExperienceMonth(start) && end < start) {
    return "O mês final não pode vir antes do mês inicial.";
  }
}

export function experienceErrors(entry: ExperienceEntry): ExperienceErrors {
  const errors: ExperienceErrors = {};
  const end = endMonthError(entry.period);

  if (!entry.company.trim()) errors.company = "Informe a empresa.";
  if (!isExperienceMonth(entry.period.start)) {
    errors.start = "Informe o mês inicial no formato AAAA-MM.";
  }
  if (end) errors.end = end;

  return errors;
}

export function firstInvalidExperience(entries: ExperienceEntry[]) {
  return entries.find(
    (entry) => Object.keys(experienceErrors(entry)).length > 0
  );
}

export function normalizeExperienceDraft(content: ExperienceDraftContent) {
  return {
    ...content,
    experiences: content.experiences.map((entry) => ({
      ...entry,
      technologies: entry.technologies
        .map((name) => name.trim())
        .filter(Boolean),
    })),
  };
}

export function moveExperience(
  entries: ExperienceEntry[],
  id: string,
  direction: Direction
) {
  const from = entries.findIndex((entry) => entry.id === id);
  const to = from + direction;
  if (from < 0 || to < 0 || to >= entries.length) return entries;

  const next = [...entries];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

export function experienceStatus(
  entry: ExperienceEntry,
  index: number,
  published: ExperienceEntry[]
) {
  return JSON.stringify(entry) === JSON.stringify(published[index])
    ? "published"
    : "draft";
}
