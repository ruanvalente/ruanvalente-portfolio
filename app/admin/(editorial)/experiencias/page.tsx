import { requireAdminOwner } from "@/lib/admin/access";
import { draftConfig } from "@/lib/admin/draft/store";
import { publisherConfig } from "@/lib/admin/publish/github";
import { publishedExperienceDraft } from "@/lib/experiences";

import { DraftPanel } from "../../draft-panel";

export default async function AdminExperiencesPage() {
  await requireAdminOwner();
  return (
    <DraftPanel
      published={publishedExperienceDraft().experiences}
      publishedBaseSha={draftConfig()?.baseSha ?? null}
      publishingEnabled={Boolean(publisherConfig())}
    />
  );
}
