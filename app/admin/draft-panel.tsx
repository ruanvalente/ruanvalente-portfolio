"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";

import { DraftExperienceFields } from "./draft-experience-fields";
import { type DraftFailure, useExperienceDraft } from "./use-experience-draft";

const draftMessages: Record<DraftFailure, string> = {
  conflict:
    "Outra aba salvou uma nova versão. Suas alterações não foram gravadas.",
  unavailable: "Não foi possível acessar o rascunho. Tente novamente.",
  unauthorized: "Sua sessão expirou. Entre novamente no painel.",
  invalid:
    "O rascunho não passou na validação. Confira os campos antes de salvar.",
};

type DraftActionsProps = {
  pending: boolean;
  unsaved: boolean;
  persisted: boolean;
  conflict: boolean;
  onLoad: () => void;
  onSave: () => void;
  onDiscard: () => void;
};

function DraftActions({
  pending,
  unsaved,
  persisted,
  conflict,
  onLoad,
  onSave,
  onDiscard,
}: DraftActionsProps) {
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const writeDisabled = pending || conflict;

  function save() {
    setConfirmDiscard(false);
    onSave();
  }

  function discard() {
    setConfirmDiscard(false);
    onDiscard();
  }

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          disabled={writeDisabled || !unsaved}
          onClick={save}
        >
          Salvar rascunho
        </Button>
        {conflict ? (
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={onLoad}
          >
            Carregar versão salva
          </Button>
        ) : null}
        {persisted && !confirmDiscard ? (
          <Button
            type="button"
            variant="outline"
            disabled={writeDisabled}
            onClick={() => setConfirmDiscard(true)}
          >
            Descartar rascunho
          </Button>
        ) : null}
      </div>
      {confirmDiscard ? (
        <div className="space-y-2">
          <p className="text-sm">
            O rascunho será descartado. A versão publicada não muda.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmDiscard(false)}
            >
              Cancelar
            </Button>
            <Button type="button" variant="destructive" onClick={discard}>
              Confirmar descarte
            </Button>
          </div>
        </div>
      ) : null}
    </>
  );
}

function DraftAlert({ failure }: { failure: DraftFailure }) {
  return (
    <div role="alert" className="space-y-2 text-sm">
      <p>{draftMessages[failure]}</p>
      {failure === "conflict" ? (
        <p>
          Se quiser manter suas alterações locais, copie os textos antes de
          carregar a versão salva.
        </p>
      ) : null}
    </div>
  );
}

function draftStatus(pending: boolean, unsaved: boolean, persisted: boolean) {
  if (pending) return "Aguarde…";
  if (unsaved) return "Alterações não salvas";
  return persisted ? "Rascunho salvo" : "Sem rascunho salvo";
}

export function DraftPanel() {
  const draft = useExperienceDraft();
  const { workspace, pending, failure, unsaved } = draft;

  return (
    <section
      aria-labelledby="draft-heading"
      className="space-y-4 border-t border-foreground/15 pt-4"
    >
      <div className="space-y-1">
        <h2 id="draft-heading" className="text-lg font-semibold">
          Rascunho de experiências
        </h2>
        <p className="text-sm text-muted-foreground">
          Salvar aqui não altera o portfólio publicado.
        </p>
      </div>
      {failure ? <DraftAlert failure={failure} /> : null}
      {workspace ? (
        <>
          <p role="status" className="text-sm font-medium">
            {draftStatus(pending, unsaved, workspace.snapshot.persisted)}
          </p>
          <DraftExperienceFields
            experiences={workspace.content.experiences}
            selectedId={workspace.selectedId}
            disabled={pending}
            onSelect={draft.selectExperience}
            onChangeTitle={draft.changeTitle}
          />
          <DraftActions
            pending={pending}
            unsaved={unsaved}
            persisted={workspace.snapshot.persisted}
            conflict={failure === "conflict"}
            onLoad={draft.load}
            onSave={draft.save}
            onDiscard={draft.discard}
          />
        </>
      ) : (
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={draft.load}
        >
          {pending ? "Carregando…" : "Abrir rascunho"}
        </Button>
      )}
    </section>
  );
}
