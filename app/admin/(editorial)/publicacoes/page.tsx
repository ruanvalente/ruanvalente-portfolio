import Link from "next/link";
import { ArrowRight, GitPullRequest } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { requireAdminOwner } from "@/lib/admin/access";
import {
  ADMIN_EXPERIENCES_PATH,
  ADMIN_PUBLICATIONS_PATH,
} from "@/lib/admin/config";
import { draftConfig } from "@/lib/admin/draft/store";
import { listPublicationRecords } from "@/lib/admin/publish/status/history";

import { PublicationShell } from "./publication-shell";

export default async function AdminPublications({
  searchParams,
}: {
  searchParams: Promise<{ cursor?: string }>;
}) {
  await requireAdminOwner();
  const { cursor } = await searchParams;
  const config = draftConfig();
  const bounded =
    typeof cursor === "string" && cursor.length <= 1024 ? cursor : undefined;
  const history =
    config &&
    (await listPublicationRecords(config.token, bounded).catch(() => null));
  return (
    <PublicationShell>
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-4xl">
          Publicações
        </h1>
        <p className="text-sm text-muted-foreground">
          Consulte o histórico de Experiências e acompanhe cada PR no painel.
        </p>
      </header>
      {!history ? (
        <p role="status">
          Não foi possível carregar o histórico. Atualize a página ou volte ao
          editor.
        </p>
      ) : null}
      {history && !history.records.length ? (
        <p>Nenhuma publicação registrada nesta página.</p>
      ) : null}
      {history?.records.length ? (
        <ul aria-label="Histórico de publicações" className="space-y-3">
          {history.records.map((record) => (
            <li key={record.number}>
              <Card className="rounded-xl">
                <CardContent className="space-y-2 p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <GitPullRequest
                      aria-hidden="true"
                      className="size-5 shrink-0 text-primary"
                    />
                    <h2 className="font-semibold">
                      Experiências · PR #{record.number}
                    </h2>
                    <Badge variant="secondary">PT-BR e EN</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Ruan Valente · Revisão{" "}
                    <code>{record.revision.slice(0, 8)}</code> · Commit enviado{" "}
                    <code>{record.openedHeadSha.slice(0, 8)}</code>
                  </p>
                  <Button
                    variant="outline"
                    asChild
                    className="h-auto min-h-11 whitespace-normal"
                  >
                    <Link
                      href={`${ADMIN_PUBLICATIONS_PATH}/${record.number}`}
                      prefetch={false}
                    >
                      Acompanhar PR #{record.number}
                      <ArrowRight aria-hidden="true" />
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        {history?.next ? (
          <Button variant="outline" asChild>
            <Link
              href={`${ADMIN_PUBLICATIONS_PATH}?cursor=${encodeURIComponent(history.next)}`}
              prefetch={false}
            >
              Mais publicações
            </Link>
          </Button>
        ) : null}
        <Button variant="ghost" asChild>
          <Link
            href={bounded ? ADMIN_PUBLICATIONS_PATH : ADMIN_EXPERIENCES_PATH}
          >
            {bounded ? "Início do histórico" : "Voltar a Experiências"}
          </Link>
        </Button>
      </div>
    </PublicationShell>
  );
}
