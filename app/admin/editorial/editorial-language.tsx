import { useId } from "react";

import type { Language } from "@/types";

const languages = [
  { value: "pt-BR", label: "PT-BR" },
  { value: "en", label: "EN" },
] as const;

type EditorialLanguageProps = {
  language: Language;
  complete: Record<Language, boolean>;
  onChange: (language: Language) => void;
};

export function EditorialLanguage({
  language,
  complete,
  onChange,
}: EditorialLanguageProps) {
  const group = useId();

  return (
    <fieldset className="min-w-0 space-y-1.5">
      <legend className="text-sm font-medium">Idioma do texto</legend>
      <div className="flex flex-wrap gap-2">
        {languages.map(({ value, label }) => (
          <label
            key={value}
            className="flex min-h-11 max-w-full cursor-pointer flex-wrap items-center gap-x-2 rounded-full border border-[hsl(var(--outline))] bg-surface px-[12px] py-1.5 text-sm wrap-anywhere has-checked:border-primary has-checked:bg-secondary has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring"
          >
            <input
              type="radio"
              name={group}
              value={value}
              checked={language === value}
              onChange={() => onChange(value)}
              className="size-4 shrink-0 accent-primary"
            />
            <span className="font-semibold">{label}</span>{" "}
            <span className="text-xs text-muted-foreground">
              {complete[value] ? "Completa" : "Pendente"}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
