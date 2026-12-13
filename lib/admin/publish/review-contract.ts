export const codexStates = [
  "draft",
  "waiting",
  "requested",
  "running",
  "clean",
  "findings",
  "stale",
  "unavailable",
  "closed",
] as const;

export type CodexReviewState = (typeof codexStates)[number];

export type CodexReview = {
  state: CodexReviewState;
  headSha: string;
  evidence?: number;
};

export function isGitSha(value: unknown): value is string {
  return typeof value === "string" && /^[a-f0-9]{40}$/.test(value);
}

export function isGitHubNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

export function manualReviewComment(headSha: string) {
  return `@codex review\n\nCommit: ${headSha}`;
}
