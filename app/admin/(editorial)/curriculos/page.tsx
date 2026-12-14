import { requireAdminOwner } from "@/lib/admin/access";
import { draftConfig } from "@/lib/admin/draft/store";
import { publisherConfig } from "@/lib/admin/publish/github";
import { resumeLocales } from "@/lib/admin/resumes/contract";
import { readResumeSnapshot } from "@/lib/admin/resumes/store";

import { EditorialShell } from "../../editorial/editorial-shell";
import { ResumeEditor } from "../../resumes/resume-editor";

async function editorData() {
  const config = draftConfig();
  if (!config) return null;
  try {
    const snapshots = await Promise.all(
      resumeLocales.map((locale) => readResumeSnapshot(config, locale))
    );
    return {
      snapshots,
      activeBase: config.baseSha,
      canPublish: Boolean(publisherConfig()),
    };
  } catch {
    return null;
  }
}

export default async function ResumesPage() {
  await requireAdminOwner();
  const data = await editorData();
  return (
    <EditorialShell section="resumes">
      <section
        aria-labelledby="resumes-heading"
        className="mx-auto max-w-4xl space-y-5 px-4 py-6 sm:px-6"
      >
        <header>
          <h1
            id="resumes-heading"
            className="text-2xl font-semibold sm:text-4xl"
          >
            Currículos
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Troque o PDF de um idioma sem alterar o outro. Aceita PDF de até 3
            MiB com no máximo 30 páginas.
          </p>
        </header>
        {data ? (
          data.snapshots.map((snapshot) => (
            <ResumeEditor
              key={snapshot.locale}
              initial={snapshot}
              activeBase={data.activeBase}
              canPublish={data.canPublish}
            />
          ))
        ) : (
          <p role="status">
            O armazenamento privado não está disponível neste ambiente.
          </p>
        )}
      </section>
    </EditorialShell>
  );
}
