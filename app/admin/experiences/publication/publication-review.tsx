import { useEffect, useRef } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BriefcaseBusiness,
  GitPullRequest,
  LockKeyhole,
} from "lucide-react";

import { ADMIN_PUBLICATIONS_PATH } from "@/lib/admin/config";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { DraftSnapshot } from "@/lib/admin/draft/contract";
import {
  type PublicationPull,
  type PublishReview,
  reviewedVersion,
} from "@/lib/admin/draft/publication";
import { cn } from "@/lib/utils";
import type { Language } from "@/types";

import type { ExperienceEntry } from "../experience-edits";
import {
  comparePublication,
  languageLabel,
  type PublicationComparison,
} from "./publication-changes";
import { CodexReviewPanel } from "./codex-review-panel";
import { usePublicationCheck } from "./use-publication-check";

const reviewTitleId = "publication-review-title";
const warningId = "publication-review-warning";
const feedbackId = "publication-review-feedback";
const actionClass =
  "h-auto min-h-11 whitespace-normal wrap-anywhere py-2 aria-disabled:cursor-not-allowed aria-disabled:opacity-70";

const changeLabels = {
  added: "Nova",
  edited: "Editada",
  hidden: "Ocultada",
  removed: "Removida",
} as const;

const notices = {
  "not-saved": "Salve as alterações do rascunho antes de confirmar.",
  "no-changes": "Não há alterações em relação ao site publicado.",
  "no-experiences":
    "Mantenha pelo menos uma experiência visível para publicar.",
  incomplete: "Complete as traduções pendentes antes de continuar.",
  "base-changed":
    "A versão publicada mudou. Volte à edição, recarregue o painel e confira a nova base antes de revisar novamente. O rascunho não foi sobrescrito.",
  "revision-changed":
    "A revisão salva mudou em outra aba. Volte à edição e reabra o painel para conferir a nova versão. O conteúdo desta aba foi preservado.",
  unavailable:
    "Não foi possível conferir a revisão. Volte à edição e tente novamente.",
  checking: "Conferindo a revisão salva…",
  sending: "Enviando a revisão confirmada…",
  opened: "PR aberto no GitHub. O site ainda não mudou.",
  recorded:
    "Já existe um PR fechado para esta revisão. Nenhum novo PR foi aberto.",
  invalid:
    "O rascunho não está pronto para publicar. Confira os campos e idiomas.",
  unauthorized: "Sua sessão expirou. Entre novamente no painel.",
  disconnected: "A criação de PR está desativada neste ambiente.",
} as const;

type Notice = keyof typeof notices;

function contentBlock(
  comparison: PublicationComparison | null,
  hasVersion: boolean,
  unsaved: boolean
): Notice | null {
  if (!comparison) return "base-changed";
  if (unsaved) return "not-saved";
  if (!comparison.changes.length) return "no-changes";
  if (!hasVersion) return "not-saved";
  if (!comparison.visibleCount) return "no-experiences";
  return comparison.missing.length ? "incomplete" : null;
}

function ReviewFeedback({
  notice,
  canRetry,
  pull,
}: {
  notice: Notice | null;
  canRetry: boolean;
  pull?: PublicationPull;
}) {
  const target = useRef<HTMLDivElement>(null);
  const alert =
    notice === "base-changed" ||
    notice === "revision-changed" ||
    notice === "unavailable" ||
    notice === "invalid" ||
    notice === "unauthorized";
  const focusFeedback = alert || Boolean(pull);

  useEffect(() => {
    if (focusFeedback) target.current?.focus();
  }, [focusFeedback, notice]);

  if (!notice) return null;
  return (
    <div
      id={feedbackId}
      ref={target}
      tabIndex={focusFeedback ? -1 : undefined}
      role={alert ? "alert" : "status"}
      className="rounded-lg border border-border bg-surface p-[12px] text-sm font-medium wrap-anywhere"
    >
      <p>
        {canRetry
          ? "O GitHub não confirmou o PR. Você pode tentar novamente com a mesma revisão."
          : notices[notice]}
      </p>
      {pull?.historyPending ? (
        <p>
          O PR foi confirmado, mas não entrou no histórico. Guarde o link do PR
          e acompanhe o status pelo painel.
        </p>
      ) : null}
      {pull ? (
        <Button
          variant="link"
          asChild
          className={cn(actionClass, "p-0 justify-start")}
        >
          <a
            href={`https://github.com/ruanvalente/ruanvalente-portfolio/pull/${pull.number}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            Abrir PR #{pull.number} no GitHub (nova aba)
          </a>
        </Button>
      ) : null}
      {pull ? (
        <Button
          variant="link"
          asChild
          className={cn(actionClass, "block w-fit p-0")}
        >
          <Link
            href={`${ADMIN_PUBLICATIONS_PATH}/${pull.number}`}
            prefetch={false}
          >
            Acompanhar PR no painel
          </Link>
        </Button>
      ) : null}
    </div>
  );
}

type Change = PublicationComparison["changes"][number];

function FieldValue({
  label,
  value,
  language,
  draft,
}: {
  label: string;
  value?: string;
  language?: Language;
  draft?: boolean;
}) {
  return (
    <div
      className={cn(
        "min-w-0 rounded-lg bg-surface p-[12px]",
        draft && "bg-surface-container"
      )}
    >
      <dt className="text-sm font-semibold text-primary">{label}</dt>
      <dd
        lang={value ? language : undefined}
        className="mt-1 text-sm whitespace-pre-wrap wrap-anywhere"
      >
        {value === undefined ? "Não consta" : value || "Não preenchido"}
      </dd>
    </div>
  );
}

function ChangeCard({ change }: { change: Change }) {
  return (
    <li className="min-w-0">
      <Card className="min-w-0 rounded-xl">
        <CardContent className="space-y-4 p-[12px] sm:p-5">
          <header className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex min-w-0 items-center gap-2 text-lg font-semibold wrap-anywhere">
              <BriefcaseBusiness
                aria-hidden="true"
                className="size-5 shrink-0 text-primary"
              />
              <span className="min-w-0">{change.company}</span>
            </h2>
            <Badge variant="secondary">{changeLabels[change.kind]}</Badge>
          </header>
          {change.fields.map((field) => {
            const locale = field.language
              ? ` · ${languageLabel[field.language]}`
              : "";
            return (
              <section key={`${field.label}${locale}`} className="space-y-2">
                <h3 className="text-sm font-semibold">
                  {field.label}
                  {locale}
                </h3>
                <dl className="grid min-w-0 gap-2 md:grid-cols-2">
                  <FieldValue
                    label="No site"
                    value={field.before}
                    language={field.language}
                  />
                  <FieldValue
                    label="No rascunho"
                    value={field.after}
                    language={field.language}
                    draft
                  />
                </dl>
              </section>
            );
          })}
        </CardContent>
      </Card>
    </li>
  );
}

function TranslationStatus({
  missing,
}: {
  missing: PublicationComparison["missing"];
}) {
  if (!missing.length)
    return <Badge variant="outline">Traduções completas</Badge>;

  return (
    <div className="space-y-1 text-sm wrap-anywhere">
      <p className="font-semibold">Traduções pendentes</p>
      <ul className="list-disc space-y-0.5 pl-5">
        {missing.map(({ id, company, language }) => (
          <li key={`${id}-${language}`}>
            {company} · {languageLabel[language]}
          </li>
        ))}
      </ul>
    </div>
  );
}

function ReviewSummary({
  comparison,
  version,
}: {
  comparison: PublicationComparison | null;
  version: string | undefined;
}) {
  const count = comparison?.changes.length;
  return (
    <header className="space-y-2">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h1
          id={reviewTitleId}
          tabIndex={-1}
          className="text-2xl font-semibold tracking-tight wrap-anywhere max-[360px]:text-xl sm:text-4xl"
        >
          Revisar publicação
        </h1>
        {comparison ? (
          <Badge variant="secondary">
            {count} {count === 1 ? "alteração" : "alterações"}
          </Badge>
        ) : null}
      </div>
      <p className="text-sm text-muted-foreground wrap-anywhere">
        Confira o que vai mudar antes de enviar ao GitHub.
      </p>
      <div className="space-y-2 rounded-lg border border-border p-[12px] text-sm wrap-anywhere">
        <p>
          <strong>Seção:</strong> Experiências
        </p>
        {comparison ? (
          <p>
            <strong>Idiomas afetados:</strong>{" "}
            {comparison.languages
              .map((lang) => languageLabel[lang])
              .join(" e ") || "Nenhum"}
          </p>
        ) : null}
        {version ? (
          <p>
            <strong>Revisão salva:</strong> {version.slice(0, 8)}
          </p>
        ) : null}
        {comparison ? <TranslationStatus missing={comparison.missing} /> : null}
      </div>
    </header>
  );
}

function ReviewActions({
  onBack,
  onConfirm,
  notice,
  canRetry,
  pull,
}: {
  onBack: () => void;
  onConfirm: () => void;
  notice: Notice | null;
  canRetry: boolean;
  pull?: PublicationPull;
}) {
  const canConfirm = !notice || canRetry;
  return (
    <div className="space-y-3 pb-[env(safe-area-inset-bottom)]">
      <div
        id={warningId}
        className="flex flex-wrap items-start gap-2 rounded-lg border border-primary/35 bg-primary/10 p-[12px] text-sm wrap-anywhere"
      >
        <LockKeyhole
          aria-hidden="true"
          className="size-5 shrink-0 text-primary"
        />
        <div className="min-w-0 flex-1 basis-[10rem] space-y-1">
          <p className="font-semibold">
            O PR será público; o site ainda não muda.
          </p>
          <p>
            Ao confirmar, o conteúdo será enviado ao repositório público. O site
            só muda após o merge manual e o deploy.
          </p>
        </div>
      </div>
      <ReviewFeedback notice={notice} canRetry={canRetry} pull={pull} />
      {pull?.status === "opened" ? (
        <CodexReviewPanel key={pull.number} pull={pull} />
      ) : null}
      <div
        role="group"
        aria-label="Ações de publicação"
        className="flex min-w-0 flex-wrap justify-end gap-2"
      >
        <Button
          type="button"
          variant="outline"
          className={cn(actionClass, "w-full sm:w-auto")}
          onClick={onBack}
        >
          <ArrowLeft aria-hidden="true" />
          Voltar à edição
        </Button>
        <Button
          type="button"
          className={cn(actionClass, "w-full sm:w-auto")}
          aria-disabled={!canConfirm}
          aria-describedby={notice ? `${warningId} ${feedbackId}` : warningId}
          onClick={canConfirm ? onConfirm : undefined}
        >
          <GitPullRequest aria-hidden="true" />
          Criar PR para revisão
        </Button>
      </div>
    </div>
  );
}

export function PublicationReview({
  snapshot,
  published,
  publishedBaseSha,
  unsaved,
  onBack,
  publish,
}: {
  snapshot: DraftSnapshot;
  published: ExperienceEntry[];
  publishedBaseSha: string | null;
  unsaved: boolean;
  onBack: () => void;
  publish?: PublishReview;
}) {
  const version = reviewedVersion(snapshot);
  const sameBase = publishedBaseSha === snapshot.baseSha;
  const comparison = sameBase
    ? comparePublication(published, snapshot.content.experiences)
    : null;
  const blocked = contentBlock(comparison, Boolean(version), unsaved);
  const flow = usePublicationCheck(blocked ? null : version, publish);
  const unavailable = publish ? null : "disconnected";
  const readiness = flow.check === "ready" ? unavailable : flow.check;
  const result = flow.result;
  const pull = result && typeof result === "object" ? result : undefined;
  const notice =
    (typeof result === "string" ? result : pull?.status) ??
    blocked ??
    readiness;

  useEffect(() => {
    if (sameBase) document.getElementById(reviewTitleId)?.focus();
  }, [sameBase]);
  const canRetry = flow.result === "unavailable" && flow.check === "ready";

  return (
    <section
      aria-labelledby={reviewTitleId}
      className="mx-auto w-full max-w-6xl space-y-5 px-[16px] py-5 sm:px-6 sm:py-7"
    >
      <Button
        type="button"
        variant="ghost"
        aria-label="Voltar à edição (início da revisão)"
        className={cn(actionClass, "hidden lg:inline-flex")}
        onClick={onBack}
      >
        <ArrowLeft aria-hidden="true" />
        Voltar à edição
      </Button>
      <ReviewSummary comparison={comparison} version={version?.revision} />
      {comparison?.changes.length ? (
        <ul aria-label="Alterações em experiências" className="space-y-3">
          {comparison.changes.map((change) => (
            <ChangeCard key={change.id} change={change} />
          ))}
        </ul>
      ) : null}
      <ReviewActions
        onBack={onBack}
        onConfirm={flow.confirm}
        notice={notice}
        canRetry={canRetry}
        pull={pull}
      />
    </section>
  );
}
