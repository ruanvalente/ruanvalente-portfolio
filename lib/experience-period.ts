import type { Language } from "@/types";

export type Period = { start: string; end: string | null };

const monthPattern = /^[1-9]\d{3}-(0[1-9]|1[0-2])$/;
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

export function isExperienceMonth(value: unknown): value is string {
  return typeof value === "string" && monthPattern.test(value);
}

export function formatExperiencePeriod({ start, end }: Period, lang: Language) {
  function formatMonth(value: string) {
    return `${months[lang][Number(value.slice(5)) - 1]} ${value.slice(0, 4)}`;
  }
  return end === null
    ? `${formatMonth(start)} — ${lang === "en" ? "Present" : "Atual"}`
    : `${formatMonth(start)} - ${formatMonth(end)}`;
}
