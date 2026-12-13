import "server-only";

import { editorialPull, readCodexReview } from "../codex-review";
import type { EditorialGitHub } from "../github";
import { isGitSha, type CodexReview } from "../review-contract";
import { readCI, readProduction, type Signal } from "./signals";

export type PublicationProgress = {
  headSha: string;
  mergeSha: string | null;
  state: "draft" | "open" | "merged" | "closed";
  ci: Signal;
  codex: CodexReview;
  mainCI: Signal | null;
  production: Signal | null;
  checkedAt: string;
  currentSha: string | null;
};

function integratedSha(pull: Awaited<ReturnType<typeof editorialPull>>) {
  if (pull?.state !== "closed" || pull.merged !== true || !pull.merged_at)
    return null;
  return isGitSha(pull.merge_commit_sha) ? pull.merge_commit_sha : null;
}

const unknown = { state: "unknown" } as const;
const unavailable = () => unknown;

function mergedSignal(
  current: string | null,
  original: string | null,
  signal: Signal | null
) {
  if (!current) return null;
  return current === original ? signal : unknown;
}

function pullState(
  pull: NonNullable<Awaited<ReturnType<typeof editorialPull>>>,
  mergeSha: string | null
): PublicationProgress["state"] {
  if (mergeSha) return "merged";
  if (pull.state === "closed") return "closed";
  return pull.draft ? "draft" : "open";
}

function activeRelease(env = process.env) {
  const sha = env.VERCEL_GIT_COMMIT_SHA;
  return env.VERCEL_ENV === "production" && isGitSha(sha) ? sha : null;
}

export async function readPublicationProgress(
  github: EditorialGitHub,
  number: number
): Promise<PublicationProgress | null> {
  const pull = await editorialPull(github, number);
  if (!pull) return null;
  const headSha = pull.head.sha;
  const mergeSha = integratedSha(pull);
  const ciPromise = readCI(headSha, pull.head.ref, "pull_request").catch(
    unavailable
  );
  const codexPromise = readCodexReview(github, number, Boolean(mergeSha)).catch(
    () => null
  );
  const mainPromise = mergeSha
    ? readCI(mergeSha, "main", "push").catch(unavailable)
    : null;
  const deployPromise = mergeSha
    ? readProduction(mergeSha).catch(unavailable)
    : null;
  const [ci, codex, mainCI, production] = await Promise.all([
    ciPromise,
    codexPromise,
    mainPromise,
    deployPromise,
  ]);
  const latest = await editorialPull(github, number);
  if (!latest) return null;
  const nextMerge = integratedSha(latest);
  const state = pullState(latest, nextMerge);
  const sameHead =
    latest.head.sha === headSha &&
    latest.draft === pull.draft &&
    latest.state === pull.state;
  return {
    headSha: latest.head.sha,
    mergeSha: nextMerge,
    state,
    ci: sameHead ? ci : unknown,
    codex:
      sameHead && codex?.headSha === headSha
        ? codex
        : { state: "unavailable", headSha: latest.head.sha },
    mainCI: mergedSignal(nextMerge, mergeSha, mainCI),
    production: mergedSignal(nextMerge, mergeSha, production),
    checkedAt: new Date().toISOString(),
    currentSha: activeRelease(),
  };
}
