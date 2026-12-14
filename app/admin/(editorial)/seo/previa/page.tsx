import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EditorialPublish } from "@/app/admin/editorial/editorial-publish";
import { requireAdminOwner } from "@/lib/admin/access";
import { ADMIN_SEO_PATH } from "@/lib/admin/config";
import { draftConfig } from "@/lib/admin/draft/store";
import { publisherConfig } from "@/lib/admin/publish/github";
import { isSeoRevision } from "@/lib/admin/seo/contract";
import { readSeoDraft, reviewSeoDraft } from "@/lib/admin/seo/drafts";
import { getSocialImagePath, LANGUAGE_PATHS } from "@/lib/locale";
import { seoImageSize, seoLanguages } from "@/lib/seo-content";
import { SITE_URL } from "@/lib/site";

async function preview(requested: unknown) {
  const store = draftConfig();
  if (!store || !isSeoRevision(requested)) return null;
  try {
    const draft = await readSeoDraft(store);
    if (draft.revision !== requested) return null;
    return {
      draft,
      revision: requested,
      active: draft.baseSha === store.baseSha,
    };
  } catch {
    return null;
  }
}

function valid(draft: Awaited<ReturnType<typeof readSeoDraft>>) {
  try {
    return Boolean(reviewSeoDraft(draft));
  } catch {
    return false;
  }
}

export default async function SeoPreview({
  searchParams,
}: {
  searchParams: Promise<{ revision?: string; lang?: string }>;
}) {
  await requireAdminOwner();
  const query = await searchParams;
  const result = await preview(query.revision);
  if (!result) notFound();
  const { draft, revision, active } = result;
  const lang = query.lang === "en" ? "en" : "pt-BR";
  const copy = draft.content[lang];
  const image = draft.images[lang];
  const src = image
    ? `data:image/webp;base64,${image.base64}`
    : (copy.image ?? getSocialImagePath(lang));
  return (
    <main className="mx-auto max-w-3xl space-y-5 px-4 py-6 wrap-anywhere">
      <Link
        className="inline-flex min-h-11 items-center underline"
        href={ADMIN_SEO_PATH}
      >
        Voltar ao SEO
      </Link>
      <h1 className="text-2xl font-semibold">Prévia privada de SEO</h1>
      <p className="text-sm">
        A aparência é ilustrativa. Plataformas de compartilhamento podem exibir
        estes dados de outra forma.
      </p>
      <nav aria-label="Idioma da prévia" className="flex flex-wrap gap-4">
        {seoLanguages.map((language) => (
          <Link
            key={language}
            prefetch={false}
            aria-current={language === lang ? "page" : undefined}
            className="inline-flex min-h-11 items-center underline"
            href={`${ADMIN_SEO_PATH}/previa?revision=${revision}&lang=${language}`}
          >
            {language === "en" ? "EN" : "PT-BR"}
          </Link>
        ))}
      </nav>
      <article
        lang={lang}
        className="min-w-0 space-y-2 overflow-hidden rounded-xl border border-border p-3 sm:p-5"
      >
        <Image
          src={src}
          alt={copy.image ? copy.alt : copy.title}
          {...seoImageSize}
          unoptimized
          className="h-auto w-full rounded-md"
        />
        <p className="text-sm text-muted-foreground">
          {new URL(LANGUAGE_PATHS[lang], SITE_URL).href}
        </p>
        <h2 className="text-xl font-semibold">{copy.title}</h2>
        <p>{copy.description}</p>
      </article>
      <section aria-labelledby="seo-review">
        <h2 id="seo-review" className="mb-2 text-xl font-semibold">
          Revisar publicação
        </h2>
        <EditorialPublish
          section="seo"
          version={{ revision, baseSha: draft.baseSha }}
          enabled={Boolean(publisherConfig())}
          valid={active && valid(draft)}
        />
      </section>
    </main>
  );
}
