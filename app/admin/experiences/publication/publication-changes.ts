import { readTechnologyName } from "@/lib/published-technologies";
import type { Language } from "@/types";

import { formatExperiencePeriod } from "@/lib/experience-period";

import { type ExperienceEntry, translationComplete } from "../experience-edits";

const reviewLanguages: readonly Language[] = ["pt-BR", "en"];
export const languageLabel: Record<Language, string> = {
  "pt-BR": "PT-BR",
  en: "EN",
};

type Field = {
  label: string;
  before: string | undefined;
  after: string | undefined;
  language?: Language;
};

type Change = {
  id: string;
  company: string;
  kind: "added" | "removed" | "hidden" | "edited";
  fields: Field[];
};

function entryFields(entry?: ExperienceEntry) {
  return [
    entry?.company,
    entry && formatExperiencePeriod(entry.period, "pt-BR"),
    entry?.technologies
      .map((ref) => readTechnologyName(ref, "pt-BR"))
      .join("\n"),
    entry?.previousRole &&
      formatExperiencePeriod(entry.previousRole.period, "pt-BR"),
  ];
}

function fieldChanges(
  before?: ExperienceEntry,
  after?: ExperienceEntry
): Field[] {
  const previous = entryFields(before);
  const next = entryFields(after);
  const shared = [
    "Empresa",
    "Período",
    "Tecnologias",
    "Período do cargo anterior",
  ].map((label, index) => ({
    label,
    before: previous[index],
    after: next[index],
  }));
  const localized = reviewLanguages.flatMap((language) => {
    const old = before?.translations[language];
    const draft = after?.translations[language];
    return [
      { label: "Cargo", before: old?.title, after: draft?.title, language },
      {
        label: "Descrição",
        before: old?.description,
        after: draft?.description,
        language,
      },
      {
        label: "Cargo anterior",
        before: before?.previousRole?.title[language],
        after: after?.previousRole?.title[language],
        language,
      },
    ];
  });
  return [...shared, ...localized].filter((f) => f.before !== f.after);
}

function removedChange(
  entry: ExperienceEntry,
  position: number,
  hidden: boolean
): Change {
  return {
    id: entry.id,
    company: entry.company,
    kind: hidden ? "hidden" : "removed",
    fields: [
      { label: "Posição na seção", before: String(position), after: undefined },
      ...fieldChanges(entry),
    ],
  };
}

export function comparePublication(
  published: ExperienceEntry[],
  draft: ExperienceEntry[]
) {
  const visible = draft.filter(({ hidden }) => !hidden);
  const hiddenIds = new Set(
    draft.filter(({ hidden }) => hidden).map(({ id }) => id)
  );
  const before = new Map(
    published.map((entry, index) => [entry.id, { entry, position: index + 1 }])
  );
  const afterIds = new Set(visible.map(({ id }) => id));

  const changes: Change[] = [];
  for (const [index, entry] of visible.entries()) {
    const previous = before.get(entry.id);
    const fields = fieldChanges(previous?.entry, entry);
    const position = index + 1;
    if (previous?.position !== position) {
      fields.unshift({
        label: "Posição na seção",
        before: previous && String(previous.position),
        after: String(position),
      });
    }
    if (fields.length)
      changes.push({
        id: entry.id,
        company: entry.company,
        kind: previous ? "edited" : "added",
        fields,
      });
  }
  for (const [index, entry] of published.entries()) {
    if (!afterIds.has(entry.id))
      changes.push(removedChange(entry, index + 1, hiddenIds.has(entry.id)));
  }

  const fields = changes.flatMap((change) => change.fields);
  const languages = reviewLanguages.filter((language) =>
    fields.some((field) => !field.language || field.language === language)
  );
  const missing = visible.flatMap((entry) =>
    reviewLanguages
      .filter((language) => !translationComplete(entry, language))
      .map((language) => ({ id: entry.id, company: entry.company, language }))
  );

  return { changes, languages, missing, visibleCount: visible.length };
}

export type PublicationComparison = ReturnType<typeof comparePublication>;
