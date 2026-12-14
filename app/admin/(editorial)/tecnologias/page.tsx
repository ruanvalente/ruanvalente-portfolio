import { requireAdminOwner } from "@/lib/admin/access";
import { draftConfig } from "@/lib/admin/draft/store";
import { readTechnologyDraft } from "@/lib/admin/technologies/drafts";

import { EditorialShell } from "../../editorial/editorial-shell";
import { TechnologyEditor } from "../../technologies/technology-editor";

export default async function TechnologiesPage() {
  await requireAdminOwner();
  const config = draftConfig();
  const draft = config
    ? await readTechnologyDraft(config).catch(() => null)
    : null;

  return (
    <EditorialShell section="technologies">
      <section className="mx-auto w-full max-w-4xl space-y-5 px-4 py-6 wrap-anywhere sm:px-6">
        <header className="space-y-2">
          <h1 className="text-2xl font-semibold sm:text-4xl">Tecnologias</h1>
          <p className="text-sm text-muted-foreground">
            Organize tecnologias, competências e a faixa de destaques. O
            rascunho é privado.
          </p>
        </header>
        {draft && config ? (
          <TechnologyEditor initial={draft} activeBase={config.baseSha} />
        ) : (
          <p role="status">
            O rascunho de tecnologias não está disponível neste ambiente.
          </p>
        )}
      </section>
    </EditorialShell>
  );
}
