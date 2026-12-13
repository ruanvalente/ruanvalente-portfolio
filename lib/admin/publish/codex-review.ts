import "server-only";

import { ADMIN_GITHUB_ID } from "@/lib/admin/config";

import { EDITORIAL_REPO, type EditorialGitHub } from "./github";
import {
  type CodexReview,
  isGitHubNumber,
  isGitSha,
  manualReviewComment,
} from "./review-contract";

const codexBotId = 199175422;
const editorialBotId = 368299899;
const maxComments = 100;
const summaryPrefix = "<!-- codex-pull-request-review-summary -->";
const stateHeader = /<!-- codex-review-state:v1 (.+) -->/;

type Comment = {
  id: number;
  body?: string;
  user?: { id: number; type: string };
};

type ReviewMarker = {
  commit_sha?: unknown;
  status?: unknown;
  has_unresolved_findings?: unknown;
};

export type EditorialPull = {
  number: number;
  state: "open" | "closed";
  draft: boolean;
  comments: number;
  merged?: boolean;
  merge_commit_sha?: string | null;
  merged_at?: string | null;
  user: { id: number; type: string };
  base: { ref: string; repo: { full_name: string } };
  head: { ref: string; sha: string; repo: { full_name: string } };
};

type GitHubReader = Pick<EditorialGitHub, "get" | "find">;

function isCodexComment(comment: Comment) {
  return comment.user?.id === codexBotId && comment.user.type === "Bot";
}

function readMarker(body: string): ReviewMarker | null {
  const line = body.match(stateHeader)?.[1];
  if (!line) return null;
  try {
    const review = JSON.parse(line)?.code_review;
    return review && typeof review === "object" ? review : null;
  } catch {
    return null;
  }
}

function markerState(
  marker: ReviewMarker | null,
  headSha: string
): CodexReview["state"] {
  if (!marker || !isGitSha(marker.commit_sha)) return "unavailable";
  if (marker.commit_sha !== headSha) return "stale";
  if (marker.status === "running" || marker.status === "queued")
    return "running";
  if (marker.status !== "completed") return "unavailable";
  if (marker.has_unresolved_findings === true) return "findings";
  if (marker.has_unresolved_findings === false) return "clean";
  return "unavailable";
}

function serviceReply(comment: Comment) {
  return (
    isCodexComment(comment) &&
    /to use codex here|usage limit|rate limit|quota exceeded/i.test(
      comment.body ?? ""
    )
  );
}

export function interpretCodexReview(
  headSha: string,
  comments: Comment[]
): CodexReview {
  const recent = comments
    .filter(({ id }) => isGitHubNumber(id))
    .toSorted((a, b) => b.id - a.id);
  const summary = recent.find(
    (entry) => isCodexComment(entry) && entry.body?.startsWith(summaryPrefix)
  );
  const state = summary
    ? markerState(readMarker(summary.body ?? ""), headSha)
    : "waiting";
  if (summary && state !== "stale") {
    return { state, headSha, evidence: summary.id };
  }

  const command = manualReviewComment(headSha);
  const request = recent.find(
    (entry) =>
      entry.user?.id === Number(ADMIN_GITHUB_ID) &&
      entry.user.type === "User" &&
      entry.body?.trim().replaceAll("\r\n", "\n") === command
  );
  if (request) {
    const failure = recent.find(
      (entry) => entry.id > request.id && serviceReply(entry)
    );
    if (failure) return { state: "unavailable", headSha, evidence: failure.id };
    return { state: "requested", headSha, evidence: request.id };
  }

  if (recent.some(serviceReply) && state === "waiting") {
    return { state: "unavailable", headSha };
  }
  return { state, headSha };
}

export async function editorialPull(github: GitHubReader, number: number) {
  const pull = await github.find<EditorialPull>(`/pulls/${number}`);
  if (
    pull?.number !== number ||
    pull.user?.id !== editorialBotId ||
    pull.user.type !== "Bot" ||
    pull.base?.ref !== "main" ||
    pull.base.repo?.full_name !== EDITORIAL_REPO ||
    !/^editorial\/experiences-[a-f0-9]{64}$/.test(pull.head?.ref) ||
    pull.head.repo?.full_name !== EDITORIAL_REPO ||
    !isGitSha(pull.head.sha)
  )
    return null;
  return pull;
}

function inactiveReview(
  pull: EditorialPull,
  includeClosed: boolean
): CodexReview | null {
  const headSha = pull.head.sha;
  if (pull.state === "closed" && !includeClosed)
    return { headSha, state: "closed" };
  if (pull.draft) return { headSha, state: "draft" };
  if (pull.comments > maxComments) return { headSha, state: "unavailable" };
  return null;
}

export async function readCodexReview(
  github: GitHubReader,
  number: number,
  includeClosed = false
) {
  const pull = await editorialPull(github, number);
  if (!pull) return null;
  const inactive = inactiveReview(pull, includeClosed);
  if (inactive) return inactive;

  const comments = await github.get<Comment[]>(
    `/issues/${number}/comments?per_page=${maxComments}`
  );
  const latest = await editorialPull(github, number);
  if (!latest) return null;
  const latestInactive = inactiveReview(latest, includeClosed);
  if (latestInactive) return latestInactive;
  if (latest.head.sha !== pull.head.sha) {
    return { state: "stale", headSha: latest.head.sha } as const;
  }

  return interpretCodexReview(latest.head.sha, comments);
}
