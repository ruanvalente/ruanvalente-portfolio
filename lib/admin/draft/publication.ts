import { isGitHubNumber, isGitSha } from "@/lib/admin/publish/review-contract";

import {
  DRAFT_BASE_HEADER,
  DRAFT_ENDPOINT,
  type DraftSnapshot,
} from "./contract";

export type ReviewedVersion = { revision: string; baseSha: string };

export type PublicationCheck =
  "ready" | "base-changed" | "revision-changed" | "unavailable";

export const PUBLICATION_ENDPOINT = "/api/admin/publish/experiences";

export type PublicationPull = {
  status: "opened" | "recorded";
  number: number;
  headSha: string;
  draft: boolean;
  historyPending?: true;
};

export type PublicationResult =
  | Exclude<PublicationCheck, "ready">
  | "invalid"
  | "no-changes"
  | "unauthorized"
  | PublicationPull;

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

export const publishReviewedVersion: PublishReview = async (version) => {
  try {
    const response = await fetch(PUBLICATION_ENDPOINT, {
      method: "POST",
      cache: "no-store",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...version, confirmed: true }),
    });
    const { status, number, headSha, draft, historyPending } =
      await response.json();
    if (
      response.ok &&
      (status === "opened" || status === "recorded") &&
      isGitHubNumber(number) &&
      isGitSha(headSha) &&
      typeof draft === "boolean"
    ) {
      return {
        status,
        number,
        headSha,
        draft,
        ...(historyPending === true ? { historyPending } : {}),
      };
    }
    if (response.status === 401) return "unauthorized";
    if (
      response.status === 409 &&
      (status === "base-changed" || status === "revision-changed")
    ) {
      return status;
    }
    if (
      response.status === 422 &&
      (status === "invalid" || status === "no-changes")
    ) {
      return status;
    }
    return "unavailable";
  } catch {
    return "unavailable";
  }
};
