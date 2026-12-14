import Link from "next/link";

import { MarqueeSection } from "@/components/shared/marquee-section";
import { SkillsSection } from "@/components/shared/skills-section";
import { Button } from "@/components/ui/button";
import { requireAdminOwner } from "@/lib/admin/access";
import { ADMIN_TECHNOLOGIES_PATH } from "@/lib/admin/config";
import { draftConfig } from "@/lib/admin/draft/store";
import { publisherConfig } from "@/lib/admin/publish/github";
import {
  isTechnologyRevision,
  type TechnologySnapshot,
} from "@/lib/admin/technologies/contract";
import { readTechnologyDraft } from "@/lib/admin/technologies/drafts";
import { technologyChanged } from "@/lib/admin/technologies/publication";
import { createTranslator } from "@/lib/i18n";
import type { Language } from "@/types";

import { EditorialPublish } from "../../../editorial/editorial-publish";
import { EditorialShell } from "../../../editorial/editorial-shell";

function TechnologyPreview({
  draft,
  revision,
  lang,
  enabled,
}: {
  draft: TechnologySnapshot;
  revision: string;
  lang: Language;
  enabled: boolean;
}) {
  const t = createTranslator(lang);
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
      <div
        lang={lang}
        className="overflow-hidden rounded-xl border border-border bg-background"
      >
        <MarqueeSection t={t} lang={lang} catalog={draft.catalog} />
        <SkillsSection t={t} lang={lang} catalog={draft.catalog} />
      </div>
      <EditorialPublish
        section="technologies"
        enabled={enabled}
        valid={technologyChanged(draft)}
        version={{ baseSha: draft.baseSha, revision }}
      />
    </>
  );
}

export default async function TechnologyPreviewPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminOwner();
  const query = await searchParams;
  const config = draftConfig();
  const revision = isTechnologyRevision(query.revision) ? query.revision : null;
  const draft =
    config && revision
      ? await readTechnologyDraft(config).catch(() => null)
      : null;
  const exact =
    draft && draft.revision === revision && draft.baseSha === config?.baseSha;

  return (
    <EditorialShell section="technologies">
      <section className="mx-auto w-full max-w-6xl space-y-4 px-4 py-6 wrap-anywhere sm:px-6">
        <header className="space-y-2">
          <h1 className="text-2xl font-semibold sm:text-4xl">
            Prévia privada de tecnologias
          </h1>
          <p className="text-sm text-muted-foreground">
            Confira a faixa e as competências da revisão salva.
          </p>
        </header>
        <Button asChild variant="outline">
          <Link href={ADMIN_TECHNOLOGIES_PATH}>Voltar ao catálogo</Link>
        </Button>
        {exact && revision && draft ? (
          <TechnologyPreview
            draft={draft}
            revision={revision}
            lang={query.lang === "en" ? "en" : "pt-BR"}
            enabled={Boolean(publisherConfig())}
          />
        ) : (
          <p role="status">
            Esta revisão não está disponível. Volte ao catálogo e confira a
            versão salva.
          </p>
        )}
      </section>
    </EditorialShell>
  );
}
