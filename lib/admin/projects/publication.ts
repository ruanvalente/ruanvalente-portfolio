import "server-only";

import type { ReviewedVersion } from "@/lib/admin/draft/publication";
import { PublicationConflict } from "@/lib/admin/publish/content-pr";
import { parseProjectCatalog } from "@/lib/project-catalog";
import { readPublishedProjects } from "@/lib/published-projects";

import {
  readProjectDraft,
  validateProjectChanges,
  type ProjectStore,
} from "./drafts";
import type { ProjectSnapshot } from "./contract";

export function projectsChanged({ catalog }: ProjectSnapshot) {
  return JSON.stringify(catalog) !== JSON.stringify(readPublishedProjects());
}

export async function confirmProjectVersion(
  store: ProjectStore,
  version: ReviewedVersion
) {
  if (store.baseSha !== version.baseSha)
    throw new PublicationConflict("base-changed");
  const snapshot = await readProjectDraft(store);
  if (
    snapshot.baseSha !== version.baseSha ||
    snapshot.revision !== version.revision
  )
    throw new PublicationConflict("revision-changed");
  const catalog = parseProjectCatalog(snapshot.catalog);
  validateProjectChanges(catalog);
  return { ...snapshot, catalog };
}
