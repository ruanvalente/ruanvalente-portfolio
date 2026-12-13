import { requireAdminOwner } from "@/lib/admin/access";
import { publishedExperienceDraft } from "@/lib/experiences";

import { DraftPanel } from "../../draft-panel";

export default async function AdminExperiencesPage() {
  await requireAdminOwner();
  return <DraftPanel published={publishedExperienceDraft().experiences} />;
}
