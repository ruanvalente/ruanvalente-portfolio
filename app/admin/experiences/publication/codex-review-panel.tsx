import { useRef, useState } from "react";
import { RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  PUBLICATION_ENDPOINT,
  type PublicationPull,
} from "@/lib/admin/draft/publication";
import {
  type CodexReview,
  codexStates,
  isGitHubNumber,
  isGitSha,
} from "@/lib/admin/publish/review-contract";

import { ReviewInstructions } from "./review-instructions";

const copy = {
  draft: "Aguardando sua ação no GitHub",
  waiting: "Aguardando o início da revisão",
  requested: "Pedido manual enviado",
  running: "Revisão do Codex em andamento",
  clean: "Revisão do Codex concluída sem pendências",
  findings: "Revisão do Codex com pendências",
  stale: "O commit mudou. A revisão anterior não vale para este commit.",
  unavailable: "Não foi possível confirmar a revisão do Codex.",
  closed: "Este PR está fechado.",
} as const;

async function checkCodexReview(number: number): Promise<CodexReview | null> {
  try {
    const response = await fetch(`${PUBLICATION_ENDPOINT}/${number}/review`, {
      cache: "no-store",
    });
    if (!response.ok) return null;
    const { state, headSha, evidence } = await response.json();
    if (!codexStates.includes(state) || !isGitSha(headSha)) return null;
    return {
      state,
      headSha,
      evidence: isGitHubNumber(evidence) ? evidence : undefined,
    };
  } catch {
    return null;
  }
}

export function CodexReviewPanel({ pull }: { pull: PublicationPull }) {
  const [review, setReview] = useState<CodexReview | null>(() =>
    pull.draft ? { state: "draft", headSha: pull.headSha } : null
  );
  const [checking, setChecking] = useState(false);
  const [failed, setFailed] = useState(false);
  const inFlight = useRef(false);

  async function refresh() {
    if (inFlight.current) return;
    inFlight.current = true;
    setChecking(true);
    const result = await checkCodexReview(pull.number);
    setReview(
      (previous) =>
        result ?? {
          state: "unavailable",
          headSha: previous?.headSha ?? pull.headSha,
        }
    );
    setFailed(!result);
    setChecking(false);
    inFlight.current = false;
  }

  const headSha = review?.headSha ?? pull.headSha;
  const evidence = review?.evidence;
  const message = review
    ? copy[review.state]
    : "Consulte o status da revisão no GitHub.";

  return (
    <section
      aria-label="Revisão do Codex"
      className="min-w-0 space-y-3 rounded-lg border border-border bg-surface p-[12px] text-sm wrap-anywhere"
    >
      <div role="status" className="space-y-1">
        <p className="font-semibold">{failed ? copy.unavailable : message}</p>
        <p>
          <strong>
            {failed ? "Último commit conhecido:" : "Commit consultado:"}
          </strong>{" "}
          <code>{headSha}</code>
        </p>
      </div>
      {review ? (
        <ReviewInstructions state={review.state} headSha={review.headSha} />
      ) : null}
      {evidence ? (
        <a
          className="inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-4"
          href={`https://github.com/ruanvalente/ruanvalente-portfolio/pull/${pull.number}#issuecomment-${evidence}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          Ver evidência no GitHub (nova aba)
        </a>
      ) : null}
      <div>
        <Button
          type="button"
          variant="outline"
          aria-disabled={checking}
          className="h-auto min-h-11 w-full whitespace-normal wrap-anywhere py-2 sm:w-auto"
          onClick={() => void refresh()}
        >
          <RefreshCw aria-hidden="true" />
          {checking ? "Consultando o GitHub…" : "Atualizar status da revisão"}
        </Button>
      </div>
      <p className="text-muted-foreground">
        O status do Codex não confirma CI, aprovação humana, merge ou deploy.
      </p>
    </section>
  );
}
