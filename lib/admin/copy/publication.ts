import "server-only";

import type { ReviewedVersion } from "@/lib/admin/draft/publication";
import { PublicationConflict } from "@/lib/admin/publish/content-pr";
import { readPublishedCopy } from "@/lib/published-copy";

import type { CopySnapshot } from "./contract";
import { readCopyDraft, type CopyStore } from "./drafts";

export function copyChanged({ copy }: CopySnapshot) {
  return JSON.stringify(copy) !== JSON.stringify(readPublishedCopy());
}

export async function confirmCopyVersion(
  store: CopyStore,
  version: ReviewedVersion
) {
  if (version.baseSha !== store.baseSha)
    throw new PublicationConflict("base-changed");
  const snapshot = await readCopyDraft(store);
  if (
    version.baseSha !== snapshot.baseSha ||
    version.revision !== snapshot.revision
  )
    throw new PublicationConflict("revision-changed");
  return snapshot;
}
