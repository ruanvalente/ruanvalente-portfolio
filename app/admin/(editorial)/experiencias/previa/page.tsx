import type { ReactNode } from "react";

import { ExperiencesSection } from "@/components/shared/experiences-section";
import { requireAdminOwner } from "@/lib/admin/access";
import type { DraftSnapshot } from "@/lib/admin/draft/contract";
import { isPreviewVersion } from "@/lib/admin/draft/preview";
import { draftConfig, readDraft } from "@/lib/admin/draft/store";
import { publishedExperienceDraft, readExperiences } from "@/lib/experiences";
import { createTranslator } from "@/lib/i18n";
import { SITE_AUTHOR } from "@/lib/site";
import type { ResolvedTheme } from "@/lib/theme";
import type { Language } from "@/types";

type Query = Record<string, string | string[] | undefined>;

async function readPreviewSnapshot() {
  const config = draftConfig();
  if (!config) return null;
  try {
    return await readDraft(config);
  } catch {
    return null;
  }
}

function PreviewDocument({
  lang,
  theme,
  children,
}: {
  lang: Language;
  theme: ResolvedTheme;
  children: ReactNode;
}) {
  return (
    <main
      lang={lang}
      data-theme={theme}
      className="min-h-dvh bg-background text-foreground wrap-anywhere"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
        <p className="font-semibold">{SITE_AUTHOR}</p>
        <p className="text-xs text-muted-foreground">
          {lang === "en" ? "EN" : "PT-BR"}
        </p>
      </div>
      {children}
    </main>
  );
}

function PreviewNotice({ children }: { children: ReactNode }) {
  return (
    <aside
      lang="pt-BR"
      className="space-y-2 border-b border-border p-4 text-sm"
    >
      {children}
    </aside>
  );
}

function PreviewExperiences({
  snapshot,
  lang,
}: {
  snapshot: DraftSnapshot;
  lang: Language;
}) {
  const visible = snapshot.content.experiences.filter((entry) => !entry.hidden);
  const missing = visible.filter(({ translations }) => {
    const { title, description } = translations[lang];
    return !title.trim() || !description.trim();
  });
  const unchanged =
    JSON.stringify(visible) ===
    JSON.stringify(publishedExperienceDraft().experiences);

  return (
    <>
      {unchanged ? (
        <PreviewNotice>
          <p>Sem alterações em relação ao publicado.</p>
        </PreviewNotice>
      ) : null}
      {missing.length > 0 ? (
        <PreviewNotice>
          <p className="font-semibold">Textos pendentes neste idioma</p>
          <ul className="list-disc space-y-1 ps-5">
            {missing.map(({ id, company, translations }) => (
              <li key={id}>
                {company}:{" "}
                {[
                  translations[lang].title.trim() ? null : "cargo",
                  translations[lang].description.trim() ? null : "descrição",
                ]
                  .filter(Boolean)
                  .join(" e ")}
              </li>
            ))}
          </ul>
        </PreviewNotice>
      ) : null}
      {visible.length ? (
        <ExperiencesSection
          lang={lang}
          t={createTranslator(lang)}
          items={readExperiences(lang, visible)}
        />
      ) : (
        <PreviewNotice>
          <p>Nenhuma experiência visível nesta revisão.</p>
        </PreviewNotice>
      )}
    </>
  );
}

export default async function AdminExperiencePreviewPage({
  searchParams,
}: {
  searchParams: Promise<Query>;
}) {
  await requireAdminOwner();
  const query = await searchParams;
  const lang = query.lang === "en" ? "en" : "pt-BR";
  const theme = query.theme === "dark" ? "dark" : "light";
  const snapshot = await readPreviewSnapshot();

  let content = (
    <PreviewNotice>
      <p>
        Não foi possível carregar a prévia. Volte à edição e tente novamente.
      </p>
    </PreviewNotice>
  );
  if (snapshot) {
    content = isPreviewVersion(query, snapshot) ? (
      <PreviewExperiences lang={lang} snapshot={snapshot} />
    ) : (
      <PreviewNotice>
        <p>Esta revisão não está mais disponível.</p>
        <p>Volte à edição e carregue a versão salva para conferi-la.</p>
      </PreviewNotice>
    );
  }

  return (
    <PreviewDocument lang={lang} theme={theme}>
      {content}
    </PreviewDocument>
  );
}
