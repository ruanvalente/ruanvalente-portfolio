import { useEffect, useRef, useState } from "react";

import {
  COPY_DRAFT_ENDPOINT,
  type CopySnapshot,
} from "@/lib/admin/copy/contract";
import {
  parseCopyContent,
  CopyContentError,
  type PortfolioCopy,
} from "@/lib/copy-content";

const unavailable = "Não foi possível salvar o rascunho.";
const errors: Record<string, string> = {
  conflict:
    "Outra aba salvou ou a base mudou. Seus ajustes continuam nesta aba.",
  unauthorized: "Sua sessão expirou. Entre novamente sem fechar esta aba.",
};

export function useCopyDraft(initial: CopySnapshot, activeBase: string) {
  const [snapshot, setSnapshot] = useState(initial);
  const [copy, setCopy] = useState(initial.copy);
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [error, setError] = useState("");
  const saving = useRef(false);
  const dirty = copy !== snapshot.copy;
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

  function edit(next: PortfolioCopy) {
    setCopy(next);
    setStatus("idle");
    setError("");
  }

  async function save() {
    if (saving.current) return;
    saving.current = true;
    setStatus("saving");
    setError("");
    try {
      const response = await fetch(COPY_DRAFT_ENDPOINT, {
        method: "PUT",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          baseSha: activeBase,
          revision: snapshot.revision,
          rebase: stale,
          copy: parseCopyContent(copy),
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
      const next = result as CopySnapshot;
      setSnapshot(next);
      setCopy(next.copy);
      setStatus("saved");
    } catch (reason) {
      setError(
        reason instanceof CopyContentError ? reason.message : unavailable
      );
      setStatus("idle");
    } finally {
      saving.current = false;
    }
  }

  return { snapshot, copy, status, error, dirty, stale, edit, save };
}
