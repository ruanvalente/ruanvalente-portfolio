import { requireAdminOwner } from "@/lib/admin/access";
import { draftConfig } from "@/lib/admin/draft/store";
import { publishedExperienceDraft } from "@/lib/experiences";

import { DraftPanel } from "../../draft-panel";

export default async function AdminExperiencesPage() {
  await requireAdminOwner();
  return (
    <DraftPanel
      published={publishedExperienceDraft().experiences}
      publishedBaseSha={draftConfig()?.baseSha ?? null}
    />
  );
}
