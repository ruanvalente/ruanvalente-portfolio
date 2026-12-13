import type { PublicationProgress } from "@/lib/admin/publish/status/publication-status";
import type { Signal } from "@/lib/admin/publish/status/signals";

const phaseLabel = {
  published: "Publicado",
  closed: "Encerrado sem publicação",
  failed: "Falhou",
  deploying: "Em deploy",
  deployed: "Deploy concluído",
  validating: "Em validação",
  waiting: "Aguardando revisão ou merge",
  unknown: "Status desconhecido",
} as const;

type Phase = keyof typeof phaseLabel;

const deploymentPhase = {
  unknown: "unknown",
  pending: "deploying",
  success: "deployed",
  failed: "failed",
  inactive: "unknown",
} as const satisfies Record<Signal["state"], Phase>;

const siteLabel = {
  published: "O site está servindo a versão deste PR em produção.",
  "before-merge": "O site segue na versão anterior a esta publicação.",
  different:
    "O site segue em outra versão. Este PR ainda não é a versão atual.",
  unknown:
    "O painel não confirmou que esta versão está no ar no endereço de produção.",
} as const;

type SiteStatus = keyof typeof siteLabel;

function siteStatus({
  mergeSha,
  currentSha,
  production,
}: PublicationProgress): SiteStatus {
  if (!mergeSha) return "before-merge";
  if (!currentSha) return "unknown";
  if (currentSha !== mergeSha) return "different";
  return production?.state === "success" ? "published" : "unknown";
}

function reviewPhase({ state, ci, codex }: PublicationProgress): Phase {
  if (ci.state === "failed" || codex.state === "findings") return "failed";

  const reviewActive = codex.state === "running" || codex.state === "requested";
  if (ci.state === "pending" || reviewActive) return "validating";

  return state === "draft" || ci.state === "success" ? "waiting" : "unknown";
}

function publicationPhase(
  progress: PublicationProgress,
  site: SiteStatus
): Phase {
  if (site === "published") return "published";
  if (progress.state === "closed") return "closed";
  const deployPhase = deploymentPhase[progress.production?.state ?? "unknown"];
  if (progress.mainCI?.state === "failed" || deployPhase === "failed")
    return "failed";

  return progress.state === "merged" ? deployPhase : reviewPhase(progress);
}

function mergeDescription(manual: boolean, mergeSha: string | null) {
  if (manual) return "Aguardando revisão humana e merge no GitHub";
  if (!mergeSha) return "Nenhum merge confirmado";
  return `Integrado em main: ${mergeSha}`;
}

export function presentPublication(progress: PublicationProgress) {
  const { state, mergeSha, ci, mainCI, production } = progress;
  const awaitingMerge = state === "draft" || state === "open";
  const site = siteStatus(progress);

  return {
    label: phaseLabel[publicationPhase(progress, site)],
    isPublished: site === "published",
    siteNotice: siteLabel[site],
    mergeDetail: mergeDescription(awaitingMerge, mergeSha),
    awaitingMerge,
    showFailure: [ci, mainCI, production].some(
      (signal) => signal?.state === "failed"
    ),
  };
}
