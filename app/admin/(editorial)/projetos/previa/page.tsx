import Link from "next/link";

import { ProjectsSection } from "@/components/shared/projects-section";
import { ShowcaseSection } from "@/components/shared/showcase-section";
import { Button } from "@/components/ui/button";
import { LanguageProvider } from "@/context/language-context";
import { requireAdminOwner } from "@/lib/admin/access";
import { ADMIN_PROJECTS_PATH } from "@/lib/admin/config";
import { draftConfig } from "@/lib/admin/draft/store";
import {
  isProjectRevision,
  type ProjectSnapshot,
} from "@/lib/admin/projects/contract";
import { readProjectDraft } from "@/lib/admin/projects/drafts";
import { projectsChanged } from "@/lib/admin/projects/publication";
import { publisherConfig } from "@/lib/admin/publish/github";
import { createTranslator } from "@/lib/i18n";
import { publishableProjects } from "@/lib/project-catalog";
import type { Language } from "@/types";

import { EditorialPublish } from "../../../editorial/editorial-publish";
import { EditorialShell } from "../../../editorial/editorial-shell";

function ProjectsPreview({
  snapshot,
  revision,
  lang,
}: {
  snapshot: ProjectSnapshot;
  revision: string;
  lang: Language;
}) {
  const t = createTranslator(lang);
  const { catalog } = snapshot;
  const complete = publishableProjects(catalog);
  return (
    <>
      <nav aria-label="Idioma da prévia" className="flex flex-wrap gap-2">
        {(["pt-BR", "en"] as const).map((locale) => (
          <Button
            asChild
            key={locale}
            variant={locale === lang ? "secondary" : "outline"}
          >
            <Link
              prefetch={false}
              aria-current={locale === lang ? "page" : undefined}
              href={`?revision=${revision}&lang=${locale}`}
            >
              {locale === "en" ? "EN" : "PT-BR"}
            </Link>
          </Button>
        ))}
      </nav>
      {!complete ? (
        <p role="status">Há projetos visíveis com tradução pendente.</p>
      ) : null}
      <div
        lang={lang}
        className="overflow-hidden rounded-xl border border-border bg-background"
      >
        <LanguageProvider initialLanguage={lang}>
          <ShowcaseSection t={t} lang={lang} catalog={catalog} />
          <ProjectsSection t={t} lang={lang} catalog={catalog} />
        </LanguageProvider>
      </div>
      <EditorialPublish
        section="projects"
        enabled={Boolean(publisherConfig())}
        valid={complete && projectsChanged(snapshot)}
        version={{ baseSha: snapshot.baseSha, revision }}
      />
    </>
  );
}

export default async function ProjectsPreviewPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminOwner();
  const query = await searchParams;
  const config = draftConfig();
  const revision = isProjectRevision(query.revision) ? query.revision : null;
  const draft =
    config && revision
      ? await readProjectDraft(config).catch(() => null)
      : null;
  const exact =
    draft && draft.revision === revision && draft.baseSha === config?.baseSha;
  return (
    <EditorialShell section="projects" backHref={ADMIN_PROJECTS_PATH}>
      <section className="mx-auto w-full max-w-6xl space-y-4 px-4 py-6 wrap-anywhere sm:px-6">
        <header className="space-y-2">
          <h1 className="text-2xl font-semibold sm:text-4xl">
            Prévia privada de projetos
          </h1>
          <p className="text-sm text-muted-foreground">
            Confira o catálogo, os filtros e os destaques da revisão salva.
          </p>
        </header>
        <Button
          asChild
          variant="outline"
          className="h-auto min-h-11 max-w-full whitespace-normal wrap-anywhere"
        >
          <Link href={ADMIN_PROJECTS_PATH}>Voltar aos projetos</Link>
        </Button>
        {exact && revision ? (
          <ProjectsPreview
            snapshot={draft}
            revision={revision}
            lang={query.lang === "en" ? "en" : "pt-BR"}
          />
        ) : (
          <p role="status">
            Esta revisão não está disponível. Volte aos projetos e confira a
            versão salva.
          </p>
        )}
      </section>
    </EditorialShell>
  );
}
