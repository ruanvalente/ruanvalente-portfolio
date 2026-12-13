import type { DraftSnapshot } from "@/lib/admin/draft/contract";
import type { Language } from "@/types";

import { EditorialField } from "./editorial/editorial-field";

const titleFields = [
  ["pt-BR", "Cargo (PT-BR)"],
  ["en", "Cargo (EN)"],
] as const;

type DraftExperienceFieldsProps = {
  experiences: DraftSnapshot["content"]["experiences"];
  selectedId: string;
  disabled: boolean;
  onSelect: (id: string) => void;
  onChangeTitle: (language: Language, title: string) => void;
};

export function DraftExperienceFields({
  experiences,
  selectedId,
  disabled,
  onSelect,
  onChangeTitle,
}: DraftExperienceFieldsProps) {
  const experience = experiences.find(({ id }) => id === selectedId);
  if (!experience) return null;

  return (
    <fieldset disabled={disabled} className="space-y-3">
      <EditorialField label="Experiência">
        {(control) => (
          <select
            {...control}
            value={selectedId}
            onChange={(event) => onSelect(event.target.value)}
          >
            {experiences.map(({ id, company }) => (
              <option key={id} value={id}>
                {company}
              </option>
            ))}
          </select>
        )}
      </EditorialField>
      {titleFields.map(([language, label]) => (
        <EditorialField key={language} label={label}>
          {(control) => (
            <input
              {...control}
              value={experience.translations[language].title}
              onChange={(event) => onChangeTitle(language, event.target.value)}
            />
          )}
        </EditorialField>
      ))}
    </fieldset>
  );
}
