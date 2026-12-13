import {
  type CodexReview,
  manualReviewComment,
} from "@/lib/admin/publish/review-contract";

type ReviewStage = Pick<CodexReview, "state">;
type ReviewInstructionProps = Pick<CodexReview, "state" | "headSha">;

function ReadyForReview({ state }: ReviewStage) {
  if (state !== "draft") return null;

  return (
    <p>
      Abra o PR no GitHub e clique em <strong>Ready for review</strong> com a
      conta conectada ao Codex. Depois, volte e atualize o status.
    </p>
  );
}

function ManualReview({ state, headSha }: ReviewInstructionProps) {
  if (state !== "waiting" && state !== "stale") return null;

  return (
    <div className="space-y-2">
      <p>
        Se a revisão automática não começar, confira a conversa do PR. Só se não
        houver um pedido ativo nem revisão válida para este commit, publique
        este comentário com sua conta conectada:
      </p>
      <pre className="rounded-md bg-surface-container p-2 whitespace-pre-wrap wrap-anywhere">
        <code>{manualReviewComment(headSha)}</code>
      </pre>
    </div>
  );
}

function ReviewInProgress({ state }: ReviewStage) {
  if (state !== "requested" && state !== "running") return null;

  return (
    <p>Aguarde o Codex no GitHub. Não envie outro pedido para este commit.</p>
  );
}

function ReviewUnavailable({ state }: ReviewStage) {
  if (state !== "unavailable") return null;

  return (
    <p>
      Veja a conversa do PR para conferir conexão da conta, limite de uso ou
      resposta do Codex. O painel não aprovou a revisão.
    </p>
  );
}

export function ReviewInstructions({ state, headSha }: ReviewInstructionProps) {
  return (
    <>
      <ReadyForReview state={state} />
      <ManualReview state={state} headSha={headSha} />
      <ReviewInProgress state={state} />
      <ReviewUnavailable state={state} />
    </>
  );
}
