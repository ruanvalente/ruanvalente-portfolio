import { useEffect, useRef, useState } from "react";

import {
  TECHNOLOGY_DRAFT_ENDPOINT,
  type TechnologySnapshot,
} from "@/lib/admin/technologies/contract";
import {
  parseTechnologyCatalog,
  TechnologyCatalogError,
} from "@/lib/technology-catalog";

const unavailable = "Não foi possível salvar o rascunho.";
const messages: Record<string, string> = {
  conflict:
    "Outra aba salvou ou a base mudou. Seus ajustes foram mantidos aqui; confira antes de recarregar.",
  unauthorized: "Sua sessão expirou. Entre novamente sem fechar esta aba.",
};

export function useTechnologyDraft(
  initial: TechnologySnapshot,
  activeBase: string
) {
  const [snapshot, setSnapshot] = useState(initial);
  const [catalog, setCatalog] = useState(initial.catalog);
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [error, setError] = useState("");
  const inFlight = useRef(false);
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

  function edit(next: TechnologySnapshot["catalog"]) {
    setCatalog(next);
    setStatus("idle");
    setError("");
  }

  async function save() {
    if (inFlight.current) return;
    inFlight.current = true;
    setStatus("saving");
    setError("");
    try {
      const response = await fetch(TECHNOLOGY_DRAFT_ENDPOINT, {
        cache: "no-store",
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          baseSha: activeBase,
          revision: snapshot.revision,
          catalog: parseTechnologyCatalog(catalog),
          rebase: stale,
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(
          typeof result.message === "string"
            ? result.message
            : (messages[result.status] ?? unavailable)
        );
        setStatus("idle");
        return;
      }
      const saved = result as TechnologySnapshot;
      setSnapshot(saved);
      setCatalog(saved.catalog);
      setStatus("saved");
    } catch (reason) {
      setError(
        reason instanceof TechnologyCatalogError ? reason.message : unavailable
      );
      setStatus("idle");
    } finally {
      inFlight.current = false;
    }
  }

  return { snapshot, catalog, dirty, stale, status, error, edit, save };
}
