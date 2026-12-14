import "server-only";

import { readPublishedTechnologies } from "@/lib/published-technologies";
import type { ReviewedVersion } from "@/lib/admin/draft/publication";
import type { draftConfig } from "@/lib/admin/draft/store";
import { PublicationConflict } from "@/lib/admin/publish/content-pr";
import { readTechnologyDraft, validateTechnologyChange } from "./drafts";
import type { TechnologySnapshot } from "./contract";

export function technologyChanged(snapshot: TechnologySnapshot) {
  return (
    JSON.stringify(snapshot.catalog) !==
    JSON.stringify(readPublishedTechnologies())
  );
}

export async function confirmTechnologyVersion(
  config: NonNullable<ReturnType<typeof draftConfig>>,
  version: ReviewedVersion
) {
  if (version.baseSha !== config.baseSha)
    throw new PublicationConflict("base-changed");
  const snapshot = await readTechnologyDraft(config);
  if (
    snapshot.revision !== version.revision ||
    snapshot.baseSha !== version.baseSha
  )
    throw new PublicationConflict("revision-changed");

  validateTechnologyChange(snapshot.catalog, snapshot.catalog);
  return snapshot;
}
