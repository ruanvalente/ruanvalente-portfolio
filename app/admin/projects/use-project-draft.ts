import { useEffect, useRef, useState } from "react";

import {
  PROJECT_DRAFT_ENDPOINT,
  type ProjectSnapshot,
} from "@/lib/admin/projects/contract";
import {
  parseProjectCatalog,
  ProjectCatalogError,
  type ProjectCatalog,
} from "@/lib/project-catalog";

const unavailable = "Não foi possível salvar o rascunho.";
const errors: Record<string, string> = {
  conflict:
    "Outra aba salvou ou a base mudou. Seus ajustes continuam nesta aba.",
  unauthorized: "Sua sessão expirou. Entre novamente sem fechar esta aba.",
};

export function useProjectDraft(initial: ProjectSnapshot, activeBase: string) {
  const [snapshot, setSnapshot] = useState(initial);
  const [catalog, setCatalog] = useState(initial.catalog);
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [error, setError] = useState("");
  const saving = useRef(false);
  const dirty = catalog !== snapshot.catalog;
  const stale = snapshot.baseSha !== activeBase;

  useEffect(() => {
    if (!dirty) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = true;
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function edit(next: ProjectCatalog) {
    setCatalog(next);
    setStatus("idle");
    setError("");
  }

  async function save() {
    if (saving.current) return;
    saving.current = true;
    setStatus("saving");
    setError("");
    try {
      const response = await fetch(PROJECT_DRAFT_ENDPOINT, {
        method: "PUT",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          baseSha: activeBase,
          revision: snapshot.revision,
          rebase: stale,
          catalog: parseProjectCatalog(catalog, true),
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(
          typeof result.message === "string"
            ? result.message
            : (errors[result.status] ?? unavailable)
        );
        setStatus("idle");
        return;
      }
      const next = result as ProjectSnapshot;
      setSnapshot(next);
      setCatalog(next.catalog);
      setStatus("saved");
    } catch (reason) {
      setError(
        reason instanceof ProjectCatalogError ? reason.message : unavailable
      );
      setStatus("idle");
    } finally {
      saving.current = false;
    }
  }

  return { snapshot, catalog, status, error, dirty, stale, edit, save };
}
