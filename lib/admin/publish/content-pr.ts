import "server-only";

import { createHash } from "node:crypto";
import * as babel from "prettier/plugins/babel";
import * as estree from "prettier/plugins/estree";
import { format } from "prettier/standalone";

import prettierConfig from "@/.prettierrc.json";
import {
  parseExperienceContent,
  publishedExperienceDraft,
  type ExperienceDraftContent,
} from "@/lib/experiences";
import { type ReviewedVersion } from "@/lib/admin/draft/publication";

import {
  EDITORIAL_OWNER,
  EDITORIAL_REPO,
  type EditorialGitHub,
} from "./github";

const contentPath = "content/experiences.json";
const baseBranch = "main";

type ExpectedCommit = { branch: string; base: string; tree: string };
type Commit = {
  sha: string;
  tree: { sha: string };
  parents: { sha: string }[];
};
type Ref = { object: { sha: string } };
type Pull = {
  number: number;
  state: "open" | "closed";
  draft: boolean;
  base: { ref: string; sha: string };
  head: { ref: string; sha: string; repo: { full_name: string } };
};

export class PublicationConflict extends Error {
  constructor(readonly reason: "base-changed" | "revision-changed") {
    super(reason);
  }
}

export async function reviewedContent(content: ExperienceDraftContent) {
  const experiences = content.experiences
    .filter(({ hidden }) => !hidden)
    .map((entry) => ({ ...entry, hidden: undefined }));

  let visible;
  try {
    visible = parseExperienceContent({ schemaVersion: 1, experiences });
  } catch {
    return { status: "invalid" } as const;
  }

  if (
    JSON.stringify(visible) ===
    JSON.stringify(publishedExperienceDraft().experiences)
  ) {
    return { status: "no-changes" } as const;
  }
  const file = await format(
    JSON.stringify({ schemaVersion: 1, experiences: visible }, null, 2),
    {
      ...prettierConfig,
      trailingComma: "es5",
      parser: "json",
      plugins: [babel, estree],
    }
  );
  return { status: "ready", file } as const;
}

function editorialBranch({ baseSha, revision }: ReviewedVersion) {
  const key = createHash("sha256")
    .update(`${baseSha}:${revision}`)
    .digest("hex");
  return `editorial/experiences-${key}`;
}

function readSha(sha: string) {
  if (!/^[a-f0-9]{40}$/.test(sha)) throw new Error("Invalid Git object");
  return sha;
}

async function exactCommit(
  github: EditorialGitHub,
  sha: string,
  expected: ExpectedCommit
) {
  const commit = await github.get<Commit>(`/git/commits/${readSha(sha)}`);
  if (
    commit.sha !== sha ||
    commit.tree.sha !== expected.tree ||
    commit.parents.length !== 1 ||
    commit.parents[0].sha !== expected.base
  ) {
    throw new Error("Existing editorial commit does not match the review");
  }
}

async function currentBase(github: EditorialGitHub, base: string) {
  const ref = await github.get<Ref>(`/git/ref/heads/${baseBranch}`);
  if (ref.object.sha !== base) throw new PublicationConflict("base-changed");
}

async function prepareCommit(
  github: EditorialGitHub,
  version: ReviewedVersion,
  file: string
): Promise<ExpectedCommit> {
  const base = await github.get<Commit>(`/git/commits/${version.baseSha}`);
  if (base.sha !== version.baseSha) throw new Error("Unexpected base commit");
  const tree = await github.post<{ sha: string }>("/git/trees", {
    base_tree: readSha(base.tree.sha),
    tree: [{ path: contentPath, mode: "100644", type: "blob", content: file }],
  });
  if (tree.sha === base.tree.sha) throw new Error("Empty editorial tree");

  return {
    branch: editorialBranch(version),
    base: version.baseSha,
    tree: readSha(tree.sha),
  };
}

async function findPull(github: EditorialGitHub, expected: ExpectedCommit) {
  const query = new URLSearchParams({
    state: "all",
    head: `${EDITORIAL_OWNER}:${expected.branch}`,
  });
  const pulls = await github.get<Pull[]>(`/pulls?${query}`);
  if (pulls.length > 1) throw new Error("Ambiguous editorial PR");
  return pulls[0];
}

async function verifyPull(
  github: EditorialGitHub,
  pull: Pull,
  expected: ExpectedCommit
) {
  if (
    !Number.isSafeInteger(pull.number) ||
    pull.number < 1 ||
    pull.head.ref !== expected.branch ||
    pull.head.repo?.full_name !== EDITORIAL_REPO ||
    pull.base.ref !== baseBranch ||
    pull.base.sha !== expected.base
  ) {
    throw new Error("Unexpected editorial PR");
  }

  await exactCommit(github, pull.head.sha, expected);
  const result = {
    number: pull.number,
    headSha: pull.head.sha,
    draft: pull.draft,
  };
  if (pull.state === "open") return { status: "opened", ...result } as const;
  if (pull.state === "closed")
    return { status: "recorded", ...result } as const;
  throw new Error("Unexpected editorial PR state");
}

async function ensureBranch(
  github: EditorialGitHub,
  expected: ExpectedCommit,
  confirmCurrent: () => Promise<void>
) {
  const endpoint = `/git/ref/heads/${expected.branch}`;
  const existing = await github.find<Ref>(endpoint);
  if (existing) return exactCommit(github, existing.object.sha, expected);

  const commit = await github.post<Commit>("/git/commits", {
    message: "content: update portfolio experiences",
    tree: expected.tree,
    parents: [expected.base],
  });
  const sha = readSha(commit.sha);
  await confirmCurrent();

  let ref;
  try {
    ref = await github.post<Ref>("/git/refs", {
      ref: `refs/heads/${expected.branch}`,
      sha,
    });
  } catch (error) {
    ref = await github.find<Ref>(endpoint);
    if (!ref) throw error;
  }
  await exactCommit(github, ref.object.sha, expected);
}

async function openDraftPull(
  github: EditorialGitHub,
  expected: ExpectedCommit
) {
  let pull;
  try {
    pull = await github.post<Pull>("/pulls", {
      title: "content: update portfolio experiences",
      head: expected.branch,
      base: baseBranch,
      draft: true,
      body: "Atualização editorial de Experiências em PT-BR e EN. Confira o diff e os checks antes do merge manual.",
    });
  } catch (error) {
    const existing = await findPull(github, expected);
    if (!existing) throw error;
    return existing;
  }
  if (pull.state !== "open" || !pull.draft)
    throw new Error("PR was not opened as a draft");
  return pull;
}

export async function createExperiencePull(
  github: EditorialGitHub,
  version: ReviewedVersion,
  file: string,
  confirmSnapshot: () => Promise<void>
) {
  async function confirmCurrent() {
    await confirmSnapshot();
    await currentBase(github, version.baseSha);
  }

  await confirmCurrent();
  const expected = await prepareCommit(github, version, file);
  const previous = await findPull(github, expected);
  if (previous) return verifyPull(github, previous, expected);

  await ensureBranch(github, expected, confirmCurrent);
  const concurrent = await findPull(github, expected);
  if (concurrent) return verifyPull(github, concurrent, expected);

  await confirmCurrent();
  const pull = await openDraftPull(github, expected);
  return verifyPull(github, pull, expected);
}
