import { useState, type FocusEvent, type MouseEventHandler } from "react";

import { Card, CardContent } from "@/components/ui/card";
import type { Language } from "@/types";

import { EditorialActions } from "../editorial/editorial-actions";
import { EditorialField } from "../editorial/editorial-field";
import { EditorialLanguage } from "../editorial/editorial-language";
import { EditorialStatusBadge } from "../editorial/editorial-status-badge";
import { ConfirmDraftAction } from "./confirm-draft-action";
import {
  type ExperienceEntry,
  type ExperienceErrors,
  translationComplete,
} from "./experience-edits";

type SharedFieldsProps = {
  entry: ExperienceEntry;
  errors: ExperienceErrors;
  onChange: (entry: ExperienceEntry) => void;
};

function ExperienceSharedFields({
  entry,
  errors,
  onChange,
}: SharedFieldsProps) {
  return (
    <>
      <EditorialField label="Empresa" error={errors.company}>
        {(control) => (
          <input
            {...control}
            value={entry.company}
            onChange={(event) =>
              onChange({ ...entry, company: event.target.value })
            }
          />
        )}
      </EditorialField>
      <div className="grid min-w-0 gap-3 sm:grid-cols-2">
        <EditorialField
          label="Mês inicial"
          hint="Use o formato AAAA-MM."
          error={errors.start}
        >
          {(control) => (
            <input
              {...control}
              type="month"
              placeholder="AAAA-MM"
              value={entry.period.start}
              onChange={(event) =>
                onChange({
                  ...entry,
                  period: { ...entry.period, start: event.target.value },
                })
              }
            />
          )}
        </EditorialField>
        <EditorialField
          label="Mês final"
          hint="Deixe em branco se for a experiência atual."
          error={errors.end}
        >
          {(control) => (
            <input
              {...control}
              type="month"
              placeholder="AAAA-MM"
              value={entry.period.end ?? ""}
              onChange={(event) =>
                onChange({
                  ...entry,
                  period: { ...entry.period, end: event.target.value || null },
                })
              }
            />
          )}
        </EditorialField>
      </div>
    </>
  );
}

type ExperienceFormProps = SharedFieldsProps & {
  status: "draft" | "published";
  pending: boolean;
  saveDisabled: boolean;
  onSave: () => void;
  onPreview: MouseEventHandler<HTMLButtonElement>;
  onRemove: () => void;
};

function revealKeyboardFocus(event: FocusEvent<HTMLDivElement>) {
  if (!event.target.matches(":focus-visible")) return;
  const { top, bottom } = event.target.getBoundingClientRect();
  if (top >= 0 && bottom <= window.innerHeight) return;
  event.target.scrollIntoView({ block: "nearest", behavior: "instant" });
}

export function ExperienceForm({
  entry,
  status,
  errors,
  pending,
  saveDisabled,
  onChange,
  onSave,
  onPreview,
  onRemove,
}: ExperienceFormProps) {
  const [language, setLanguage] = useState<Language>("pt-BR");
  const localeLabel = language === "en" ? "EN" : "PT-BR";
  const translation = entry.translations[language];
  const complete = {
    en: translationComplete(entry, "en"),
    "pt-BR": translationComplete(entry, "pt-BR"),
  };

  function changeTranslation(field: "title" | "description", value: string) {
    onChange({
      ...entry,
      translations: {
        ...entry.translations,
        [language]: { ...translation, [field]: value },
      },
    });
  }

  return (
    <Card className="min-w-0 rounded-xl" onFocus={revealKeyboardFocus}>
      <CardContent className="space-y-4 p-[16px] sm:p-6">
        <header className="flex flex-wrap items-start justify-between gap-2">
          <h2
            id="experience-editor-title"
            tabIndex={-1}
            className="text-xl font-semibold wrap-anywhere"
          >
            Editar experiência
          </h2>
          <EditorialStatusBadge status={status} />
        </header>
        <fieldset className="min-w-0 space-y-4" disabled={pending}>
          <legend className="sr-only">Dados da experiência</legend>
          <ExperienceSharedFields
            entry={entry}
            errors={errors}
            onChange={onChange}
          />
          <EditorialLanguage
            language={language}
            complete={complete}
            onChange={setLanguage}
          />
          <EditorialField label={`Cargo (${localeLabel})`}>
            {(control) => (
              <input
                {...control}
                value={translation.title}
                lang={language}
                onChange={(event) =>
                  changeTranslation("title", event.target.value)
                }
              />
            )}
          </EditorialField>
          <EditorialField label={`Descrição (${localeLabel})`}>
            {(control) => (
              <textarea
                {...control}
                rows={4}
                value={translation.description}
                lang={language}
                onChange={(event) =>
                  changeTranslation("description", event.target.value)
                }
              />
            )}
          </EditorialField>
          <EditorialField
            label="Tecnologias"
            hint="Digite uma tecnologia por linha."
          >
            {(control) => (
              <textarea
                {...control}
                rows={3}
                value={entry.technologies.join("\n")}
                onChange={(event) =>
                  onChange({
                    ...entry,
                    technologies: event.target.value.split("\n"),
                  })
                }
              />
            )}
          </EditorialField>
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="size-4 shrink-0 accent-primary"
              checked={Boolean(entry.hidden)}
              onChange={(event) =>
                onChange({
                  ...entry,
                  hidden: event.target.checked || undefined,
                })
              }
            />
            Ocultar esta experiência na próxima publicação
          </label>
        </fieldset>
        <ConfirmDraftAction
          label="Remover do rascunho"
          message="A experiência será removida só do rascunho. O site publicado não muda."
          confirmLabel="Confirmar remoção"
          disabled={pending}
          onConfirm={onRemove}
        />
        <EditorialActions
          advance="preview"
          onSave={onSave}
          onAdvance={onPreview}
          saveDisabled={saveDisabled}
          pending={pending}
          notice="A prévia mostra a última versão salva."
        />
      </CardContent>
    </Card>
  );
}
