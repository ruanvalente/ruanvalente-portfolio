import {
  DRAFT_BASE_HEADER,
  DRAFT_ENDPOINT,
  type DraftSnapshot,
} from "./contract";

export type ReviewedVersion = { revision: string; baseSha: string };

export type PublicationCheck =
  "ready" | "base-changed" | "revision-changed" | "unavailable";

export type PublicationResult =
  Exclude<PublicationCheck, "ready"> | "submitted";

export type PublishReview = (
  reviewed: ReviewedVersion
) => Promise<PublicationResult>;

export function reviewedVersion(
  snapshot: DraftSnapshot
): ReviewedVersion | null {
  if (!snapshot.persisted || !snapshot.revision) return null;
  return { revision: snapshot.revision, baseSha: snapshot.baseSha };
}

export async function checkReviewedVersion(
  version: ReviewedVersion,
  signal?: AbortSignal
): Promise<PublicationCheck> {
  try {
    const response = await fetch(DRAFT_ENDPOINT, { cache: "no-store", signal });
    if (!response.ok) return "unavailable";

    const liveBase = response.headers.get(DRAFT_BASE_HEADER);
    if (!liveBase) return "unavailable";
    if (liveBase !== version.baseSha) return "base-changed";

    const current = reviewedVersion((await response.json()) as DraftSnapshot);
    if (
      current?.revision !== version.revision ||
      current.baseSha !== version.baseSha
    ) {
      return "revision-changed";
    }
    return "ready";
  } catch {
    return "unavailable";
  }
}
