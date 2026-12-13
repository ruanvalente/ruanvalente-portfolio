import {
  Bot,
  Check,
  Clock,
  GitMerge,
  GitPullRequest,
  LockKeyhole,
  Rocket,
  TriangleAlert,
} from "lucide-react";

import { ReviewInstructions } from "../../../experiences/publication/review-instructions";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { PublicationProgress } from "@/lib/admin/publish/status/publication-status";
import type { Signal } from "@/lib/admin/publish/status/signals";
import { cn } from "@/lib/utils";

const ciLabels = {
  unknown: "CI sem confirmação",
  pending: "CI em andamento",
  success: "CI passou",
  failed: "CI falhou ou foi interrompida",
  inactive: "CI não executada",
} satisfies Record<Signal["state"], string>;

const codexLabels = {
  draft: "Aguardando marcar como pronto no GitHub",
  waiting: "Aguardando revisão do Codex",
  requested: "Revisão do Codex solicitada",
  running: "Codex em revisão",
  clean: "Codex sem pendências",
  findings: "Codex encontrou pendências",
  stale: "Revisão de outro commit",
  unavailable: "Revisão do Codex sem confirmação",
  closed: "PR fechado",
} as const;

const prLabels = {
  draft: "PR em rascunho",
  open: "PR aberto",
  merged: "PR integrado",
  closed: "PR fechado sem merge",
} as const;

const deployLabels = {
  unknown: "Sem confirmação da Vercel",
  pending: "Deploy de produção em andamento",
  success: "Deploy de produção concluído",
  failed: "Deploy de produção falhou",
  inactive: "Deploy de produção inativo",
} as const;

type Tone = "neutral" | "success" | "pending" | "failed";

const glyph = {
  neutral: "bg-surface-container text-muted-foreground",
  success:
    "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200",
  pending: "bg-primary/12 text-primary",
  failed: "bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200",
} as const;

function signalTone(signal?: Signal | null): Tone {
  if (
    signal?.state === "success" ||
    signal?.state === "failed" ||
    signal?.state === "pending"
  )
    return signal.state;
  return "neutral";
}

function overall(progress: PublicationProgress, live: boolean) {
  const { state, ci, codex, production, mainCI } = progress;
  if (live) return "Publicado";
  if (state === "closed") return "Encerrado sem publicação";
  if (production?.state === "failed" || mainCI?.state === "failed")
    return "Falhou";
  if (state === "merged") {
    if (production?.state === "pending") return "Em deploy";
    if (production?.state === "success") return "Deploy concluído";
    return "Status desconhecido";
  }
  if (ci.state === "failed" || codex.state === "findings") return "Falhou";
  if (
    ci.state === "pending" ||
    codex.state === "running" ||
    codex.state === "requested"
  )
    return "Em validação";
  if (state === "draft" || ci.state === "success")
    return "Aguardando revisão ou merge";
  return "Status desconhecido";
}

function Step({
  title,
  detail,
  Icon,
  tone = "neutral",
  href,
  linkLabel,
}: {
  title: string;
  detail: string;
  Icon: typeof Check;
  tone?: Tone;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <li className="relative flex min-w-0 items-start gap-3 not-last:pb-3 not-last:before:absolute not-last:before:top-8 not-last:before:bottom-0 not-last:before:left-[15px] not-last:before:w-px not-last:before:bg-border">
      <span
        className={cn(
          "relative grid size-8 shrink-0 place-items-center rounded-lg",
          glyph[tone]
        )}
      >
        <Icon aria-hidden="true" className="size-4" />
      </span>
      <div className="min-w-0 space-y-0.5">
        <h3 className="text-sm font-semibold">{title}</h3>
        <p className="text-sm text-muted-foreground">{detail}</p>
        {href ? (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center text-sm font-medium text-primary underline underline-offset-4"
          >
            {linkLabel} (nova aba)
          </a>
        ) : null}
      </div>
    </li>
  );
}

function siteNotice(progress: PublicationProgress, live: boolean) {
  if (live) return "O site está servindo a versão deste PR em produção.";
  if (!progress.mergeSha)
    return "O site segue na versão anterior a esta publicação.";
  if (progress.currentSha && progress.currentSha !== progress.mergeSha) {
    return "O site segue em outra versão. Este PR ainda não é a versão atual.";
  }
  return "O painel não confirmou que esta versão está no ar no endereço de produção.";
}

export function PublicationTimeline({
  progress,
  pullUrl,
}: {
  progress: PublicationProgress;
  pullUrl: string;
}) {
  const {
    state,
    headSha,
    mergeSha,
    ci,
    codex,
    mainCI,
    production,
    currentSha,
  } = progress;
  const live = Boolean(
    mergeSha && mergeSha === currentSha && production?.state === "success"
  );
  const pendingMerge = state === "open" || state === "draft";
  const codexDetail = codexLabels[codex.state];
  const productionDetail = production
    ? deployLabels[production.state]
    : "Ainda não iniciado por este PR";
  const mergeDetail = pendingMerge
    ? "Aguardando revisão humana e merge no GitHub"
    : mergeSha
      ? `Integrado em main: ${mergeSha}`
      : "Nenhum merge confirmado";
  const Verdict = ci.state === "success" ? Check : Clock;

  return (
    <div className="space-y-3">
      <Badge
        variant={live ? "default" : "secondary"}
        className="h-auto whitespace-normal"
      >
        {overall(progress, live)}
      </Badge>
      <Card className="rounded-xl">
        <CardContent className="space-y-4 p-4 sm:p-5">
          <div className="space-y-1 border-b border-border/60 pb-3">
            <h2 className="font-semibold">
              Experiências · linha de publicação
            </h2>
            <p className="text-sm text-muted-foreground">
              Commit do PR: <code>{headSha}</code>
            </p>
          </div>
          <ol aria-label="Etapas da publicação">
            <Step
              title={prLabels[state]}
              detail="Atualização editorial de Experiências em PT-BR e EN"
              Icon={GitPullRequest}
            />
            <Step
              title="CI do PR"
              detail={ciLabels[ci.state]}
              Icon={Verdict}
              tone={signalTone(ci)}
              href={ci.href}
              linkLabel="Ver CI do PR"
            />
            <Step
              title="Revisão técnica"
              detail={codexDetail}
              Icon={Bot}
              href={
                codex.evidence
                  ? `${pullUrl}#issuecomment-${codex.evidence}`
                  : undefined
              }
              linkLabel="Ver revisão no GitHub"
            />
            <Step
              title="Merge manual"
              detail={mergeDetail}
              Icon={GitMerge}
              tone={mergeSha ? "success" : "neutral"}
            />
            {mainCI ? (
              <Step
                title="CI da main"
                detail={ciLabels[mainCI.state]}
                Icon={Check}
                tone={signalTone(mainCI)}
                href={mainCI.href}
                linkLabel="Ver CI da main"
              />
            ) : null}
            <Step
              title="Deploy de produção"
              detail={productionDetail}
              Icon={Rocket}
              tone={signalTone(production)}
              href={production?.href}
              linkLabel="Ver deploy confirmado pela Vercel"
            />
          </ol>
        </CardContent>
      </Card>
      <p className="flex items-start gap-2 text-sm text-muted-foreground">
        <LockKeyhole aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        {siteNotice(progress, live)}
      </p>
      {currentSha ? (
        <p className="text-sm text-muted-foreground">
          Commit servido nesta consulta: <code>{currentSha}</code>
        </p>
      ) : null}
      {pendingMerge ? (
        <div className="text-sm">
          <ReviewInstructions review={codex} />
        </div>
      ) : null}
      {ci.state === "failed" ||
      mainCI?.state === "failed" ||
      production?.state === "failed" ? (
        <p className="flex items-start gap-2 text-sm">
          <TriangleAlert
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0"
          />
          Abra os detalhes da etapa que falhou. A consulta não altera o rascunho
          nem repete o deploy.
        </p>
      ) : null}
    </div>
  );
}
