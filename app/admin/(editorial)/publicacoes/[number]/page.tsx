import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { requireAdminOwner } from "@/lib/admin/access";
import { ADMIN_PUBLICATIONS_PATH } from "@/lib/admin/config";
import { draftConfig } from "@/lib/admin/draft/store";
import {
  EDITORIAL_REPO,
  publisherConfig,
  withEditorialGitHub,
} from "@/lib/admin/publish/github";
import { isGitHubNumber } from "@/lib/admin/publish/review-contract";
import { readPublicationRecord } from "@/lib/admin/publish/status/history";
import { readPublicationProgress } from "@/lib/admin/publish/status/publication-status";

import { PublicationShell } from "../publication-shell";
import { PublicationTimeline } from "./publication-timeline";
import { RefreshStatus } from "./refresh-status";

const checkedAt = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "America/Belem",
});

export default async function PublicationDetails({
  params,
}: {
  params: Promise<{ number: string }>;
}) {
  await requireAdminOwner();
  const { number: routeNumber } = await params;
  const number = Number(routeNumber);
  if (!/^\d+$/.test(routeNumber) || !isGitHubNumber(number)) notFound();

  const draft = draftConfig();
  const publisher = publisherConfig();
  const recordPromise =
    draft && readPublicationRecord(draft.token, number).catch(() => null);
  const progressPromise = publisher
    ? withEditorialGitHub(
        publisher,
        (github) => readPublicationProgress(github, number),
        "review"
      ).catch(() => undefined)
    : undefined;
  const [record, progress] = await Promise.all([
    recordPromise,
    progressPromise,
  ]);
  if (progress === null) notFound();
  const pullUrl = `https://github.com/${EDITORIAL_REPO}/pull/${number}`;
  return (
    <PublicationShell detail>
      <header className="space-y-2">
        <div className="flex items-center gap-1 text-sm text-muted-foreground">
          <Link
            href={ADMIN_PUBLICATIONS_PATH}
            className="inline-flex min-h-11 items-center underline underline-offset-4"
          >
            Publicações
          </Link>
          <ChevronRight aria-hidden="true" className="size-4" />
          Detalhes
        </div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-4xl">
          Acompanhar PR
        </h1>
        <p className="text-sm text-muted-foreground">
          Experiências · PT-BR e EN · PR #{number}
        </p>
      </header>
      {progress ? (
        <PublicationTimeline progress={progress} pullUrl={pullUrl} />
      ) : (
        <p role="status">
          Status desconhecido. Não foi possível confirmar este PR no GitHub.
          Tente atualizar. O rascunho não foi alterado.
        </p>
      )}
      <div role="status" className="space-y-1 text-sm text-muted-foreground">
        {progress ? (
          <p>
            Última consulta:{" "}
            <time dateTime={progress.checkedAt}>
              {checkedAt.format(new Date(progress.checkedAt))}
            </time>{" "}
            (Belém)
          </p>
        ) : null}
        {record ? (
          <p>
            Ruan Valente · Revisão salva{" "}
            <code>{record.revision.slice(0, 8)}</code> · Registro de{" "}
            <time dateTime={record.recordedAt}>
              {checkedAt.format(new Date(record.recordedAt))}
            </time>
          </p>
        ) : null}
      </div>
      <footer className="flex flex-wrap gap-2 border-t border-border/60 pt-4 pb-[env(safe-area-inset-bottom)]">
        {progress ? (
          <Button
            asChild
            variant="outline"
            className="min-h-11 w-full sm:w-auto"
          >
            <a
              href={pullUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Abrir PR no GitHub (nova aba)"
            >
              Abrir PR no GitHub <ArrowUpRight aria-hidden="true" />
            </a>
          </Button>
        ) : null}
        <RefreshStatus />
      </footer>
    </PublicationShell>
  );
}
