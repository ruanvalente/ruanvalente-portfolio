"use client";

import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import type { ReviewedVersion } from "@/lib/admin/draft/publication";
import { isGitHubNumber } from "@/lib/admin/publish/review-contract";

const copy: Record<string, string> = {
  "base-changed": "A versão publicada mudou. Volte ao editor e confira a base.",
  "revision-changed":
    "Existe outra revisão salva. Volte ao editor para conferi-la.",
  "no-changes": "A revisão salva é igual ao perfil que já está no ar.",
  invalid: "Complete os dois idiomas, inclusive os textos alternativos.",
  unauthorized: "Sua sessão expirou. Entre novamente no painel.",
  unavailable:
    "O GitHub não confirmou o PR. Tente de novo com esta revisão salva.",
};

type Result =
  | { kind: "error"; text: string }
  | { kind: "opened" | "recorded"; number: number };

async function submitProfile(version: ReviewedVersion): Promise<Result> {
  try {
    const response = await fetch("/api/admin/publish/profile", {
      method: "POST",
      cache: "no-store",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...version, confirmed: true }),
    });
    const { status, number } = await response.json();
    if (
      response.ok &&
      (status === "opened" || status === "recorded") &&
      isGitHubNumber(number)
    ) {
      return { kind: status, number };
    }
    return {
      kind: "error",
      text: Object.hasOwn(copy, status) ? copy[status] : copy.unavailable,
    };
  } catch {
    return { kind: "error", text: copy.unavailable };
  }
}

function PublishedPull({
  result,
}: {
  result: Exclude<Result, { kind: "error" }>;
}) {
  const message =
    result.kind === "opened"
      ? "PR criado em rascunho. A revisão e o merge são feitos no GitHub."
      : "Esta revisão já tem um PR fechado no GitHub.";
  return (
    <div role="status" className="space-y-2 text-sm wrap-anywhere">
      <p>{message}</p>
      <a
        className="inline-flex min-h-11 items-center font-medium text-primary underline"
        href={`https://github.com/ruanvalente/ruanvalente-portfolio/pull/${result.number}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        Abrir PR #{result.number} no GitHub (nova aba)
      </a>
    </div>
  );
}

export function ProfilePublish({
  version,
  enabled,
  valid,
}: {
  version: ReviewedVersion;
  enabled: boolean;
  valid: boolean;
}) {
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const inFlight = useRef(false);

  if (!enabled)
    return <p className="text-sm">Publicação desativada neste ambiente.</p>;
  if (!valid)
    return (
      <p className="text-sm">
        Complete os textos em PT-BR e EN antes de enviar ao GitHub.
      </p>
    );
  if (result && result.kind !== "error")
    return <PublishedPull result={result} />;

  async function publish() {
    if (!confirmed || inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setResult(await submitProfile(version));
    setBusy(false);
    inFlight.current = false;
  }

  return (
    <div className="space-y-2 text-sm wrap-anywhere">
      <p>
        O PR será público. O site não muda até a revisão, o merge manual e o
        deploy.
      </p>
      <label className="flex min-h-11 cursor-pointer items-start gap-2">
        <input
          type="checkbox"
          className="mt-1 accent-primary"
          checked={confirmed}
          onChange={(event) => setConfirmed(event.target.checked)}
        />
        Conferi a foto e os dois idiomas desta revisão.
      </label>
      <Button
        type="button"
        disabled={!confirmed || busy}
        onClick={() => void publish()}
      >
        {busy ? "Enviando revisão…" : "Criar PR para revisão"}
      </Button>
      {result?.kind === "error" ? <p role="alert">{result.text}</p> : null}
    </div>
  );
}
