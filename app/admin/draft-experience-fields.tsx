import type { DraftSnapshot } from "@/lib/admin/draft/contract";
import type { Language } from "@/types";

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
      <div className="space-y-1">
        <label className="block text-sm font-medium" htmlFor="draft-experience">
          Experiência
        </label>
        <select
          id="draft-experience"
          className="min-h-11 w-full rounded-md border border-foreground/25 bg-card px-3"
          value={selectedId}
          onChange={(event) => onSelect(event.target.value)}
        >
          {experiences.map(({ id, company }) => (
            <option key={id} value={id}>
              {company}
            </option>
          ))}
        </select>
      </div>
      {titleFields.map(([language, label]) => (
        <div key={language} className="space-y-1">
          <label
            className="block text-sm font-medium"
            htmlFor={`draft-title-${language}`}
          >
            {label}
          </label>
          <input
            id={`draft-title-${language}`}
            className="min-h-11 w-full rounded-md border border-foreground/25 bg-card px-3"
            value={experience.translations[language].title}
            onChange={(event) => onChangeTitle(language, event.target.value)}
          />
        </div>
      ))}
    </fieldset>
  );
}
