"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronRight, Eye, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { DraftSnapshot } from "@/lib/admin/draft/contract";
import { publishReviewedVersion } from "@/lib/admin/draft/publication";
import { cn } from "@/lib/utils";

import { EditorialShell } from "./editorial/editorial-shell";
import { ConfirmDraftAction } from "./experiences/confirm-draft-action";
import {
  type ExperienceEntry,
  experienceErrors,
  experienceStatus,
  firstInvalidExperience,
} from "./experiences/experience-edits";
import { ExperienceForm } from "./experiences/experience-form";
import { ExperienceList } from "./experiences/experience-list";
import { ExperiencePreview } from "./experiences/experience-preview";
import { PublicationReview } from "./experiences/publication/publication-review";
import { usePreviewView } from "./experiences/use-preview-view";
import { type DraftFailure, useExperienceDraft } from "./use-experience-draft";

const draftMessages: Record<DraftFailure, string> = {
  conflict:
    "Outra aba salvou uma nova versão. Suas alterações não foram gravadas.",
  unavailable: "Não foi possível acessar o rascunho. Tente novamente.",
  unauthorized: "Sua sessão expirou. Entre novamente no painel.",
  invalid:
    "O rascunho não passou na validação. Confira os campos antes de salvar.",
};

const flexibleButton = "h-auto min-h-11 whitespace-normal wrap-anywhere py-2";

function DraftFailureNotice({
  failure,
  pending,
  onReload,
}: {
  failure: DraftFailure | null;
  pending: boolean;
  onReload: () => void;
}) {
  if (!failure) return null;

  return (
    <div
      role="alert"
      className="space-y-2 rounded-lg border border-outline-variant bg-card p-[12px] text-sm wrap-anywhere"
    >
      <p>{draftMessages[failure]}</p>
      {failure === "conflict" ? (
        <>
          <p>
            Se quiser manter suas alterações locais, copie os textos antes de
            carregar a versão salva.
          </p>
          <Button
            type="button"
            variant="outline"
            className={flexibleButton}
            disabled={pending}
            onClick={onReload}
          >
            Carregar versão salva
          </Button>
        </>
      ) : null}
    </div>
  );
}

function DraftOpening({
  pending,
  onLoad,
}: {
  pending: boolean;
  onLoad: () => void;
}) {
  return (
    <Card className="min-w-0 max-w-xl rounded-xl">
      <CardContent className="space-y-3 p-[16px]">
        <h2 className="text-lg font-semibold">Rascunho de experiências</h2>
        <p className="text-sm text-muted-foreground">
          Salvar aqui não altera o portfólio publicado.
        </p>
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={onLoad}
        >
          {pending ? "Carregando…" : "Abrir rascunho"}
        </Button>
      </CardContent>
    </Card>
  );
}

function useDraftUnloadWarning(unsaved: boolean) {
  useEffect(() => {
    if (!unsaved) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = true;
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);
}

type Draft = ReturnType<typeof useExperienceDraft>;
type Workspace = NonNullable<Draft["workspace"]>;

function draftStatus(unsaved: boolean, persisted: boolean) {
  if (unsaved) return "Alterações não salvas";
  return persisted ? "Rascunho salvo" : "Sem rascunho salvo";
}

function useEditorView(draft: Draft) {
  const [editing, setEditing] = useState(false);
  const [validate, setValidate] = useState(false);
  const returnFocus = useRef<HTMLButtonElement>(null);

  function showEditor(trigger: HTMLButtonElement) {
    returnFocus.current = trigger;
    setEditing(true);
    requestAnimationFrame(() =>
      document.getElementById("experience-editor-title")?.focus()
    );
  }

  function showList() {
    setEditing(false);
    requestAnimationFrame(() => {
      if (returnFocus.current?.isConnected) returnFocus.current.focus();
      else document.getElementById("experience-list-title")?.focus();
    });
  }

  function create(trigger: HTMLButtonElement) {
    draft.addExperience();
    showEditor(trigger);
  }

  function select(id: string, trigger: HTMLButtonElement) {
    draft.selectExperience(id);
    showEditor(trigger);
  }

  function remove(id: string) {
    draft.removeExperience(id);
    showList();
  }

  function save(entries: ExperienceEntry[]) {
    const invalid = firstInvalidExperience(entries);
    if (!invalid) {
      draft.save();
      return;
    }
    draft.selectExperience(invalid.id);
    setValidate(true);
    setEditing(true);
    requestAnimationFrame(() =>
      document
        .querySelector<HTMLElement>('#experience-editor [aria-invalid="true"]')
        ?.focus()
    );
  }

  function reload() {
    setValidate(false);
    draft.load();
  }

  function discard() {
    setValidate(false);
    draft.discard();
  }

  return {
    editing: editing && Boolean(draft.workspace?.content.experiences.length),
    validate,
    showList,
    create,
    select,
    remove,
    save,
    reload,
    discard,
  };
}

type EditorView = ReturnType<typeof useEditorView>;
type PreviewView = ReturnType<typeof usePreviewView>;

function ExperiencesTitle({
  editing,
  pending,
  onCreate,
}: {
  editing: boolean;
  pending: boolean;
  onCreate?: (trigger: HTMLButtonElement) => void;
}) {
  return (
    <header className={cn("space-y-2", editing && "hidden lg:block")}>
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium text-muted-foreground">
        <span>Conteúdo</span>
        <ChevronRight aria-hidden="true" className="size-3.5 shrink-0" />
        <span>Experiências</span>
      </p>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight wrap-anywhere max-[360px]:text-xl sm:text-4xl">
          Experiências
        </h1>
        {onCreate ? (
          <Button
            type="button"
            variant="outline"
            className={cn("w-full sm:w-auto", flexibleButton)}
            disabled={pending}
            onClick={(event) => onCreate(event.currentTarget)}
          >
            <Plus aria-hidden="true" />
            Nova experiência
          </Button>
        ) : null}
      </div>
      <p className="text-sm text-muted-foreground sm:text-base">
        Edite e organize sua trajetória sem alterar o site publicado.
      </p>
    </header>
  );
}

function DraftRecovery({
  persisted,
  failure,
  pending,
  onReload,
  onDiscard,
}: {
  persisted: boolean;
  failure: DraftFailure | null;
  pending: boolean;
  onReload: () => void;
  onDiscard: () => void;
}) {
  return (
    <>
      <DraftFailureNotice
        failure={failure}
        pending={pending}
        onReload={onReload}
      />
      {persisted ? (
        <ConfirmDraftAction
          label="Descartar rascunho"
          message="O rascunho inteiro será descartado. A versão publicada não muda."
          confirmLabel="Confirmar descarte"
          disabled={pending || failure === "conflict"}
          onConfirm={onDiscard}
        />
      ) : null}
    </>
  );
}

function DraftWorkspace({
  workspace,
  draft,
  view,
  preview,
  onReview,
  published,
}: {
  workspace: Workspace;
  draft: Draft;
  view: EditorView;
  preview: PreviewView;
  onReview: () => void;
  published: ExperienceEntry[];
}) {
  const { pending, failure, unsaved } = draft;
  const {
    snapshot,
    selectedId,
    content: { experiences },
  } = workspace;
  const selectedIndex = experiences.findIndex(
    (entry) => entry.id === selectedId
  );
  const selected = experiences[selectedIndex];
  const saveDisabled = !unsaved || failure === "conflict";
  const save = () => view.save(experiences);
  const listLayout = preview.open
    ? !selected && "hidden xl:block"
    : view.editing && "hidden lg:block";

  return (
    <>
      <p
        role="status"
        aria-label="Estado do rascunho"
        className={cn(
          "text-sm font-medium wrap-anywhere",
          preview.open && "hidden xl:block"
        )}
      >
        {draftStatus(unsaved, snapshot.persisted)}
      </p>
      <div
        className={cn(
          "grid min-w-0 gap-5",
          preview.open
            ? "items-start xl:grid-cols-2"
            : "lg:grid-cols-[minmax(0,1fr)_minmax(0,1.65fr)]"
        )}
      >
        <div
          className={cn(
            "min-w-0",
            listLayout,
            preview.open && selected && "hidden"
          )}
        >
          <ExperienceList
            entries={experiences}
            published={published}
            selectedId={selectedId}
            pending={pending}
            onSelect={view.select}
            onMove={draft.reorder}
          />
          <Button
            type="button"
            variant="outline"
            className={cn("mt-3", flexibleButton, selected && "lg:hidden")}
            disabled={pending}
            onClick={preview.show}
          >
            <Eye aria-hidden="true" />
            Prévia
          </Button>
          {unsaved ? (
            <Button
              type="button"
              variant="outline"
              className={cn("mt-3", flexibleButton, selected && "lg:hidden")}
              disabled={pending || saveDisabled}
              onClick={save}
            >
              Salvar alterações da lista
            </Button>
          ) : null}
        </div>
        {selected ? (
          <section
            id="experience-editor"
            aria-labelledby="experience-editor-title"
            className={cn(
              "min-w-0",
              preview.open
                ? "hidden xl:block"
                : !view.editing && "hidden lg:block"
            )}
          >
            <ExperienceForm
              key={selected.id}
              entry={selected}
              status={experienceStatus(selected, selectedIndex, published)}
              errors={view.validate ? experienceErrors(selected) : {}}
              pending={pending}
              onChange={draft.changeExperience}
              onSave={save}
              onPreview={preview.show}
              saveDisabled={saveDisabled}
              onRemove={() => view.remove(selected.id)}
            />
          </section>
        ) : null}
        {preview.open ? (
          <ExperiencePreview
            snapshot={snapshot}
            unsaved={unsaved}
            onBack={preview.close}
            onReview={onReview}
          />
        ) : null}
      </div>
      <div className={cn(preview.open && "hidden xl:block")}>
        <DraftRecovery
          persisted={snapshot.persisted}
          failure={failure}
          pending={pending}
          onReload={view.reload}
          onDiscard={view.discard}
        />
      </div>
    </>
  );
}

type ReviewSelection = { snapshot: DraftSnapshot; unsaved: boolean };

export function DraftPanel({
  published,
  publishedBaseSha,
  publishingEnabled = false,
}: {
  published: ExperienceEntry[];
  publishedBaseSha: string | null;
  publishingEnabled?: boolean;
}) {
  const draft = useExperienceDraft();
  const view = useEditorView(draft);
  const preview = usePreviewView();
  const [review, setReview] = useState<ReviewSelection | null>(null);
  const onBack = view.editing ? view.showList : undefined;

  useDraftUnloadWarning(draft.unsaved);

  function openReview() {
    if (!draft.workspace) return;
    setReview({ snapshot: draft.workspace.snapshot, unsaved: draft.unsaved });
  }

  function closeReview() {
    setReview(null);
    preview.close();
  }

  const workspaceBack = preview.open ? preview.close : onBack;

  return (
    <EditorialShell onBack={review ? closeReview : workspaceBack}>
      <div
        hidden={Boolean(review)}
        className={cn(
          "mx-auto w-full space-y-5 px-[16px] py-5 sm:px-6 sm:py-7",
          preview.open ? "max-w-[90rem]" : "max-w-6xl"
        )}
      >
        <div className={cn(preview.open && "hidden xl:block")}>
          <ExperiencesTitle
            editing={view.editing}
            pending={draft.pending}
            onCreate={draft.workspace ? view.create : undefined}
          />
        </div>
        {draft.workspace ? (
          <DraftWorkspace
            workspace={draft.workspace}
            draft={draft}
            view={view}
            preview={preview}
            onReview={openReview}
            published={published}
          />
        ) : (
          <>
            <DraftOpening pending={draft.pending} onLoad={draft.load} />
            <DraftFailureNotice
              failure={draft.failure}
              pending={draft.pending}
              onReload={view.reload}
            />
          </>
        )}
      </div>
      {review ? (
        <PublicationReview
          snapshot={review.snapshot}
          published={published}
          publishedBaseSha={publishedBaseSha}
          unsaved={review.unsaved}
          onBack={closeReview}
          publish={publishingEnabled ? publishReviewedVersion : undefined}
        />
      ) : null}
    </EditorialShell>
  );
}
