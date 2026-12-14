import { requireAdminOwner } from "@/lib/admin/access";
import { draftConfig } from "@/lib/admin/draft/store";
import { readSeoDraft } from "@/lib/admin/seo/drafts";
import { EditorialShell } from "../../editorial/editorial-shell";
import { SeoEditor } from "../../seo/seo-editor";

async function editorData() {
  const store = draftConfig();
  if (!store) return null;
  try {
    return { initial: await readSeoDraft(store), activeBase: store.baseSha };
  } catch {
    return null;
  }
}

export default async function SeoPage() {
  await requireAdminOwner();
  const data = await editorData();
  return (
    <EditorialShell section="seo">
      <section
        className="mx-auto max-w-4xl space-y-4 px-4 py-6 wrap-anywhere sm:px-6"
        aria-labelledby="seo-title"
      >
        <header>
          <h1 id="seo-title" className="text-2xl font-semibold sm:text-4xl">
            SEO
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Edite título, descrição e imagem de compartilhamento por idioma.
            Endereços e regras de indexação não são editáveis.
          </p>
        </header>
        {data ? (
          <SeoEditor {...data} />
        ) : (
          <p role="status">
            O rascunho de SEO não está disponível neste ambiente.
          </p>
        )}
      </section>
    </EditorialShell>
  );
}
