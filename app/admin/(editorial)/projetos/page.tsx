import { requireAdminOwner } from "@/lib/admin/access";
import { draftConfig } from "@/lib/admin/draft/store";
import { readProjectDraft } from "@/lib/admin/projects/drafts";
import { readPublishedTechnologies } from "@/lib/published-technologies";

import { EditorialShell } from "../../editorial/editorial-shell";
import { ProjectEditor } from "../../projects/project-editor";

export default async function ProjectsPage() {
  await requireAdminOwner();
  const config = draftConfig();
  const draft = config
    ? await readProjectDraft(config).catch(() => null)
    : null;

  return (
    <EditorialShell section="projects">
      <section className="mx-auto w-full max-w-4xl space-y-5 px-4 py-6 wrap-anywhere sm:px-6">
        <header className="space-y-2">
          <h1 className="text-2xl font-semibold sm:text-4xl">Projetos</h1>
          <p className="text-sm text-muted-foreground">
            Edite o catálogo nos dois idiomas, organize filtros e fixe os
            destaques. Salvar o rascunho não altera o site.
          </p>
        </header>
        {draft && config ? (
          <ProjectEditor
            initial={draft}
            activeBase={config.baseSha}
            technologies={readPublishedTechnologies().items}
          />
        ) : (
          <p role="status">
            O rascunho de projetos não está disponível neste ambiente.
          </p>
        )}
      </section>
    </EditorialShell>
  );
}
