import Link from "next/link";

import { ContactSection } from "@/components/shared/contact-section";
import { CtaSection } from "@/components/shared/cta-section";
import { Footer } from "@/components/shared/footer";
import { PrinciplesSection } from "@/components/shared/principles-section";
import { Button } from "@/components/ui/button";
import { LanguageProvider } from "@/context/language-context";
import { requireAdminOwner } from "@/lib/admin/access";
import { ADMIN_COPY_PATH } from "@/lib/admin/config";
import { isCopyRevision, type CopySnapshot } from "@/lib/admin/copy/contract";
import { readCopyDraft } from "@/lib/admin/copy/drafts";
import { copyChanged } from "@/lib/admin/copy/publication";
import { draftConfig } from "@/lib/admin/draft/store";
import { publisherConfig } from "@/lib/admin/publish/github";
import { navigationLinks } from "@/lib/copy-navigation";
import { createTranslator } from "@/lib/i18n";
import type { Language } from "@/types";

import { EditorialPublish } from "../../../editorial/editorial-publish";
import { EditorialShell } from "../../../editorial/editorial-shell";

function CopyPreview({
  snapshot,
  revision,
  lang,
}: {
  snapshot: CopySnapshot;
  revision: string;
  lang: Language;
}) {
  const { copy } = snapshot;
  const labels: Readonly<Partial<Record<string, string>>> = copy.strings[lang];
  const liveTranslator = createTranslator(lang);
  const t = (key: string) => labels[key] ?? liveTranslator(key);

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
        <LanguageProvider
          initialLanguage={lang}
          previewStrings={copy.strings[lang]}
        >
          <nav className="wrap py-4" aria-label={t("nav.primary")}>
            <ul className="flex flex-wrap gap-3 text-sm">
              {navigationLinks.map(({ key }) => (
                <li key={key}>{t(key)}</li>
              ))}
              <li>{t("nav.resume")}</li>
            </ul>
            <p className="mt-3 text-sm">
              {t("hero.cta.projects")} · {t("hero.cta.contact")}
            </p>
          </nav>
          <PrinciplesSection t={t} order={copy.principles} />
          <CtaSection t={t} email={copy.contact.email} preview />
          <ContactSection t={t} contact={copy.contact} preview />
          <Footer />
        </LanguageProvider>
      </div>
      <EditorialPublish
        section="copy"
        enabled={Boolean(publisherConfig())}
        valid={copyChanged(snapshot)}
        version={{ baseSha: snapshot.baseSha, revision }}
      />
    </>
  );
}

export default async function CopyPreviewPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminOwner();
  const query = await searchParams;
  const config = draftConfig();
  const revision = isCopyRevision(query.revision) ? query.revision : null;
  const draft =
    config && revision ? await readCopyDraft(config).catch(() => null) : null;
  const exact =
    draft && draft.revision === revision && draft.baseSha === config?.baseSha;
  return (
    <EditorialShell section="copy" backHref={ADMIN_COPY_PATH}>
      <section className="mx-auto w-full max-w-6xl space-y-4 px-4 py-6 wrap-anywhere sm:px-6">
        <header className="space-y-2">
          <h1 className="text-2xl font-semibold sm:text-4xl">
            Prévia privada dos textos
          </h1>
          <p className="text-sm text-muted-foreground">
            Confira a revisão salva sem abrir links nem enviar mensagens.
          </p>
        </header>
        <Button
          asChild
          variant="outline"
          className="h-auto min-h-11 max-w-full whitespace-normal wrap-anywhere"
        >
          <Link href={ADMIN_COPY_PATH}>Voltar aos textos</Link>
        </Button>
        {exact && revision ? (
          <CopyPreview
            snapshot={draft}
            revision={revision}
            lang={query.lang === "en" ? "en" : "pt-BR"}
          />
        ) : (
          <p role="status">
            Esta revisão não está disponível. Volte aos textos e confira a
            versão salva.
          </p>
        )}
      </section>
    </EditorialShell>
  );
}
