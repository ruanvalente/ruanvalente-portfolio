import Link from "next/link";
import { ArrowUpRight, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ADMIN_PUBLICATIONS_PATH } from "@/lib/admin/config";
import type { PublicationDetailsData } from "@/lib/admin/publish/status/publication-details";

import { PublicationShell } from "../publication-shell";
import { PublicationTimeline } from "./publication-timeline";
import { RefreshStatus } from "./refresh-status";

const belemTime = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "America/Belem",
});

function PublicationHeading({ number }: { number: number }) {
  return (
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
  );
}

function PublicationMetadata({
  checkedAt,
  record,
}: {
  checkedAt?: string;
  record: PublicationDetailsData["record"];
}) {
  return (
    <div role="status" className="space-y-1 text-sm text-muted-foreground">
      {checkedAt ? (
        <p>
          Última consulta:{" "}
          <time dateTime={checkedAt}>
            {belemTime.format(new Date(checkedAt))}
          </time>{" "}
          (Belém)
        </p>
      ) : null}
      {record ? (
        <p>
          Ruan Valente · Revisão salva{" "}
          <code>{record.revision.slice(0, 8)}</code> · Registro de{" "}
          <time dateTime={record.recordedAt}>
            {belemTime.format(new Date(record.recordedAt))}
          </time>
        </p>
      ) : null}
    </div>
  );
}

function PublicationActions({ pullUrl }: { pullUrl?: string }) {
  return (
    <footer className="flex flex-wrap gap-2 border-t border-border/60 pt-4 pb-[env(safe-area-inset-bottom)]">
      {pullUrl ? (
        <Button asChild variant="outline" className="min-h-11 w-full sm:w-auto">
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
  );
}

export function PublicationDetailsView({
  details: { number, record, status },
}: {
  details: PublicationDetailsData;
}) {
  const confirmed = status.kind === "confirmed" ? status : null;

  return (
    <PublicationShell detail>
      <PublicationHeading number={number} />
      {confirmed ? (
        <PublicationTimeline
          progress={confirmed.progress}
          pullUrl={confirmed.pullUrl}
        />
      ) : (
        <p role="status">
          Status desconhecido. Não foi possível confirmar este PR no GitHub.
          Tente atualizar. O rascunho não foi alterado.
        </p>
      )}
      <PublicationMetadata
        checkedAt={confirmed?.progress.checkedAt}
        record={record}
      />
      <PublicationActions pullUrl={confirmed?.pullUrl} />
    </PublicationShell>
  );
}
