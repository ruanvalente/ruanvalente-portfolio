"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  DRAFT_ENDPOINT,
  type DraftSnapshot,
  type DraftWrite,
} from "@/lib/admin/draft/contract";
import type { Language } from "@/types";

const draftMessages = {
  conflict:
    "Outra aba salvou uma nova versão. Suas alterações não foram gravadas.",
  unavailable: "Não foi possível acessar o rascunho. Tente novamente.",
  unauthorized: "Sua sessão expirou. Entre novamente no painel.",
  invalid:
    "O rascunho não passou na validação. Confira os campos antes de salvar.",
};

type Failure = keyof typeof draftMessages;

export function DraftPanel() {
  const [snapshot, setSnapshot] = useState<DraftSnapshot | null>(null);
  const [content, setContent] = useState<DraftSnapshot["content"] | null>(null);
  const [selectedId, setSelectedId] = useState("");
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const experience = content?.experiences.find(
    (entry) => entry.id === selectedId
  );
  const unsaved = Boolean(snapshot && content !== snapshot.content);

  async function request(change?: DraftWrite) {
    setBusy(true);
    setFailure(null);
    setConfirmDiscard(false);
    try {
      const response = await fetch(DRAFT_ENDPOINT, {
        cache: "no-store",
        ...(change && {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(change),
        }),
      });
      if (!response.ok) {
        setFailure(
          response.status === 409
            ? "conflict"
            : response.status === 401
              ? "unauthorized"
              : response.status === 400
                ? "invalid"
                : "unavailable"
        );
        return;
      }
      const next = (await response.json()) as DraftSnapshot;
      setSnapshot(next);
      setContent(next.content);
      setSelectedId((previous) =>
        next.content.experiences.some(({ id }) => id === previous)
          ? previous
          : (next.content.experiences[0]?.id ?? "")
      );
    } catch {
      setFailure("unavailable");
    } finally {
      setBusy(false);
    }
  }

  function changeTitle(language: Language, title: string) {
    setContent(
      (previous) =>
        previous && {
          ...previous,
          experiences: previous.experiences.map((entry) =>
            entry.id === selectedId
              ? {
                  ...entry,
                  translations: {
                    ...entry.translations,
                    [language]: { ...entry.translations[language], title },
                  },
                }
              : entry
          ),
        }
    );
  }

  function submit(operation: DraftWrite["operation"]) {
    if (!content || !snapshot) return;

    const { revision, baseSha } = snapshot;
    void request(
      operation === "discard"
        ? { operation, revision, baseSha }
        : { operation, revision, baseSha, content }
    );
  }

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
      {failure && (
        <div role="alert" className="space-y-2 text-sm">
          <p>{draftMessages[failure]}</p>
          {failure === "conflict" && (
            <p>
              Se quiser manter suas alterações locais, copie os textos antes de
              carregar a versão salva.
            </p>
          )}
        </div>
      )}
      {!snapshot ? (
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={() => void request()}
        >
          {busy ? "Carregando…" : "Abrir rascunho"}
        </Button>
      ) : (
        <>
          <p role="status" className="text-sm font-medium">
            {busy
              ? "Aguarde…"
              : unsaved
                ? "Alterações não salvas"
                : snapshot.persisted
                  ? "Rascunho salvo"
                  : "Sem rascunho salvo"}
          </p>
          {experience && (
            <fieldset disabled={busy} className="space-y-3">
              <div className="space-y-1">
                <label
                  className="block text-sm font-medium"
                  htmlFor="draft-experience"
                >
                  Experiência
                </label>
                <select
                  id="draft-experience"
                  className="min-h-11 w-full rounded-md border border-foreground/25 bg-card px-3"
                  value={selectedId}
                  onChange={(event) => setSelectedId(event.target.value)}
                >
                  {content?.experiences.map(({ id, company }) => (
                    <option key={id} value={id}>
                      {company}
                    </option>
                  ))}
                </select>
              </div>
              {(
                [
                  ["pt-BR", "Cargo (PT-BR)"],
                  ["en", "Cargo (EN)"],
                ] as const
              ).map(([language, label]) => (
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
                    onChange={(event) =>
                      changeTitle(language, event.target.value)
                    }
                  />
                </div>
              ))}
            </fieldset>
          )}
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              disabled={busy || !unsaved || failure === "conflict"}
              onClick={() => submit("save")}
            >
              Salvar rascunho
            </Button>
            {failure === "conflict" && (
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => void request()}
              >
                Carregar versão salva
              </Button>
            )}
            {snapshot.persisted && !confirmDiscard && (
              <Button
                type="button"
                variant="outline"
                disabled={busy || failure === "conflict"}
                onClick={() => setConfirmDiscard(true)}
              >
                Descartar rascunho
              </Button>
            )}
          </div>
          {confirmDiscard && (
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
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => submit("discard")}
                >
                  Confirmar descarte
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
