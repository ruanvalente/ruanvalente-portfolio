import {
  type CodexReview,
  manualReviewComment,
} from "@/lib/admin/publish/review-contract";

export function ReviewInstructions({ review }: { review: CodexReview | null }) {
  if (review?.state === "draft") {
    return (
      <p>
        Abra o PR no GitHub e clique em <strong>Ready for review</strong> com a
        conta conectada ao Codex. Depois, volte e atualize o status.
      </p>
    );
  }

  if (review?.state === "waiting" || review?.state === "stale") {
    return (
      <div className="space-y-2">
        <p>
          Se a revisão automática não começar, confira a conversa do PR. Só se
          não houver um pedido ativo nem revisão válida para este commit,
          publique este comentário com sua conta conectada:
        </p>
        <pre className="rounded-md bg-surface-container p-2 whitespace-pre-wrap wrap-anywhere">
          <code>{manualReviewComment(review.headSha)}</code>
        </pre>
      </div>
    );
  }

  if (review?.state === "requested" || review?.state === "running") {
    return (
      <p>Aguarde o Codex no GitHub. Não envie outro pedido para este commit.</p>
    );
  }

  if (review?.state === "unavailable") {
    return (
      <p>
        Veja a conversa do PR para conferir conexão da conta, limite de uso ou
        resposta do Codex. O painel não aprovou a revisão.
      </p>
    );
  }

  return null;
}
