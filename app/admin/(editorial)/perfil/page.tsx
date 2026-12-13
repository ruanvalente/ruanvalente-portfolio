import { requireAdminOwner } from "@/lib/admin/access";
import { draftConfig } from "@/lib/admin/draft/store";
import { readProfileDraft } from "@/lib/admin/profile/drafts";

import { EditorialShell } from "../../editorial/editorial-shell";
import { ProfileEditor } from "../../profile/profile-editor";

async function getDraft() {
  const config = draftConfig();
  if (!config) return null;

  try {
    return {
      snapshot: await readProfileDraft(config),
      activeBase: config.baseSha,
    };
  } catch {
    return null;
  }
}

export default async function ProfilePage() {
  await requireAdminOwner();
  const draft = await getDraft();
  return (
    <EditorialShell section="profile">
      <section
        className="mx-auto w-full max-w-5xl space-y-5 px-4 py-6 wrap-anywhere sm:px-6"
        aria-labelledby="profile-title"
      >
        <header>
          <h1 id="profile-title" className="text-2xl font-semibold sm:text-4xl">
            Perfil e foto
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Edite a apresentação e a seção Sobre em PT-BR e EN. O rascunho fica
            privado.
          </p>
        </header>
        {draft ? (
          <ProfileEditor
            initial={draft.snapshot}
            activeBase={draft.activeBase}
          />
        ) : (
          <p role="status">
            O rascunho de perfil não está disponível neste ambiente.
          </p>
        )}
      </section>
    </EditorialShell>
  );
}
