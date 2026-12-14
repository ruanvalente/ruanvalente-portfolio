import { requireAdminOwner } from "@/lib/admin/access";
import { draftConfig } from "@/lib/admin/draft/store";
import { readCopyDraft } from "@/lib/admin/copy/drafts";

import { EditorialShell } from "../../editorial/editorial-shell";
import { CopyEditor } from "../../copy/copy-editor";

export default async function CopyPage() {
  await requireAdminOwner();
  const config = draftConfig();
  const draft = config ? await readCopyDraft(config).catch(() => null) : null;

  return (
    <EditorialShell section="copy">
      <section className="mx-auto w-full max-w-4xl space-y-5 px-4 py-6 wrap-anywhere sm:px-6">
        <header className="space-y-2">
          <h1 className="text-2xl font-semibold sm:text-4xl">
            Textos e contato
          </h1>
          <p className="text-sm text-muted-foreground">
            Edite princípios, chamadas, contato, rodapé e navegação nos dois
            idiomas. Salvar o rascunho não altera o site.
          </p>
        </header>
        {draft && config ? (
          <CopyEditor initial={draft} activeBase={config.baseSha} />
        ) : (
          <p role="status">
            O rascunho de textos não está disponível neste ambiente.
          </p>
        )}
      </section>
    </EditorialShell>
  );
}
