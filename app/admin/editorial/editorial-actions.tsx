import type { MouseEventHandler } from "react";
import { ArrowRight, Eye } from "lucide-react";

import { Button } from "@/components/ui/button";

const nextActions = {
  preview: { label: "Prévia", Icon: Eye },
  review: { label: "Revisar publicação", Icon: ArrowRight },
} as const;

const actionClass =
  "h-auto min-h-11 flex-1 basis-[8.5rem] whitespace-normal wrap-anywhere py-2 aria-disabled:cursor-not-allowed aria-disabled:opacity-70 sm:flex-none";

type EditorialActionsProps = {
  advance: keyof typeof nextActions;
  onAdvance?: MouseEventHandler<HTMLButtonElement>;
  advanceDisabled?: boolean;
  onSave?: () => void;
  saveDisabled?: boolean;
  pending?: boolean;
  notice?: string;
  error?: string;
};

export function EditorialActions({
  advance,
  onAdvance,
  advanceDisabled,
  onSave,
  saveDisabled,
  pending,
  notice,
  error,
}: EditorialActionsProps) {
  const { label, Icon } = nextActions[advance];
  const canSave = !(pending || saveDisabled);
  const canAdvance = Boolean(onAdvance) && !(pending || advanceDisabled);

  return (
    <div
      role="group"
      aria-label="Ações editoriais"
      className="flex min-w-0 flex-wrap items-start gap-3 border-t border-outline-variant pt-3 pb-[env(safe-area-inset-bottom)] sm:items-center"
    >
      <div className="min-w-0 grow basis-full space-y-1 text-sm wrap-anywhere sm:basis-0">
        <p role="status" className="text-muted-foreground">
          {pending ? "Salvando rascunho…" : notice}
        </p>
        <p role="alert" className="font-medium">
          {error}
        </p>
      </div>
      <div className="flex w-full flex-wrap gap-2 sm:w-auto">
        {onSave ? (
          <Button
            type="button"
            variant="outline"
            className={actionClass}
            aria-disabled={!canSave}
            onClick={canSave ? onSave : undefined}
          >
            Salvar rascunho
          </Button>
        ) : null}
        <Button
          type="button"
          className={actionClass}
          aria-disabled={!canAdvance}
          onClick={canAdvance ? onAdvance : undefined}
        >
          {label}
          <Icon aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
