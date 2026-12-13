import Link from "next/link";
import { notFound } from "next/navigation";

import { AboutSection } from "@/components/shared/about-section";
import { HeroSection } from "@/components/shared/hero-section";
import { requireAdminOwner } from "@/lib/admin/access";
import { ADMIN_PROFILE_PATH } from "@/lib/admin/config";
import { draftConfig } from "@/lib/admin/draft/store";
import { readProfileDraft } from "@/lib/admin/profile/drafts";
import { createTranslator } from "@/lib/i18n";
import { publisherConfig } from "@/lib/admin/publish/github";
import { parseProfileContent } from "@/lib/profile-content";

import { ProfilePublish } from "../../../profile/profile-publish";

function ready(profile: unknown) {
  try {
    parseProfileContent(profile);
    return true;
  } catch {
    return false;
  }
}

async function getPreview(revision: unknown) {
  const config = draftConfig();
  if (!config || typeof revision !== "string") return null;
  try {
    const draft = await readProfileDraft(config);
    return draft.revision === revision ? draft : null;
  } catch {
    return null;
  }
}

export default async function ProfilePreview({
  searchParams,
}: {
  searchParams: Promise<{ revision?: string; lang?: string }>;
}) {
  await requireAdminOwner();
  const { revision, lang: requested } = await searchParams;
  const draft = await getPreview(revision);
  if (!draft?.revision) notFound();

  const lang = requested === "en" ? "en" : "pt-BR";
  const copy = draft.profile.translations[lang];
  const portrait = draft.portrait
    ? `data:image/webp;base64,${draft.portrait.base64}`
    : draft.profile.portrait;
  const t = createTranslator(lang);

  return (
    <main lang={lang} className="bg-background text-foreground">
      <aside
        lang="pt-BR"
        className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3 text-sm"
      >
        <span>Prévia privada · {lang === "en" ? "EN" : "PT-BR"}</span>
        <Link
          className="inline-flex min-h-11 items-center underline"
          href={ADMIN_PROFILE_PATH}
        >
          Voltar ao perfil
        </Link>
      </aside>
      <section
        lang="pt-BR"
        className="mx-auto max-w-4xl space-y-3 p-4 wrap-anywhere"
        aria-label="Opções da prévia"
      >
        <nav aria-label="Idioma da prévia" className="flex flex-wrap gap-3">
          <Link
            href={`${ADMIN_PROFILE_PATH}/previa?revision=${draft.revision}&lang=pt-BR`}
            prefetch={false}
            aria-current={lang === "pt-BR" ? "page" : undefined}
            className="inline-flex min-h-11 items-center underline"
          >
            PT-BR
          </Link>
          <Link
            href={`${ADMIN_PROFILE_PATH}/previa?revision=${draft.revision}&lang=en`}
            prefetch={false}
            aria-current={lang === "en" ? "page" : undefined}
            className="inline-flex min-h-11 items-center underline"
          >
            EN
          </Link>
        </nav>
        <p className="text-sm">
          Texto alternativo da foto: <span lang={lang}>{copy.portraitAlt}</span>
        </p>
      </section>
      <HeroSection t={t} copy={copy} portrait={portrait} />
      <AboutSection t={t} copy={copy} />
      <section
        lang="pt-BR"
        className="mx-auto max-w-4xl space-y-3 p-4 wrap-anywhere"
        aria-labelledby="profile-review-heading"
      >
        <h2 id="profile-review-heading" className="text-xl font-semibold">
          Revisar publicação
        </h2>
        <ProfilePublish
          version={{ revision: draft.revision, baseSha: draft.baseSha }}
          enabled={Boolean(publisherConfig())}
          valid={ready(draft.profile)}
        />
      </section>
    </main>
  );
}
