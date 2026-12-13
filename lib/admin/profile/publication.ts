import "server-only";

import { draftConfig } from "@/lib/admin/draft/store";
import { PublicationConflict } from "@/lib/admin/publish/content-pr";
import type { ReviewedVersion } from "@/lib/admin/draft/publication";
import { parseProfileContent } from "@/lib/profile-content";
import { readPublishedProfile } from "@/lib/published-profile";

import { readProfileDraft } from "./drafts";
import { checkedDraftPortrait } from "./portrait";

type DraftStore = NonNullable<ReturnType<typeof draftConfig>>;

export async function confirmProfileVersion(
  config: DraftStore,
  version: ReviewedVersion
) {
  if (config.baseSha !== version.baseSha)
    throw new PublicationConflict("base-changed");
  const draft = await readProfileDraft(config);
  if (
    draft.revision !== version.revision ||
    draft.baseSha !== version.baseSha
  ) {
    throw new PublicationConflict("revision-changed");
  }
  return draft;
}

export function prepareProfilePublication(
  draft: Awaited<ReturnType<typeof readProfileDraft>>
) {
  const published = readPublishedProfile();
  const profile = parseProfileContent(draft.profile);
  if (JSON.stringify(profile) === JSON.stringify(published)) return null;

  const portrait = draft.portrait
    ? checkedDraftPortrait(draft.portrait, profile.portrait)
    : null;
  if (!portrait && profile.portrait !== published.portrait) {
    throw new Error("Profile portrait is not part of this revision");
  }

  return { file: JSON.stringify(profile, null, 2) + "\n", portrait };
}
