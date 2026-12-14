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
import type { PortfolioCopy } from "@/lib/copy-content";
import {
  isSeoImagePath,
  type SeoContent,
  type SeoImage,
} from "@/lib/seo-content";
import type { ProjectCatalog } from "@/lib/project-catalog";
import type { TechnologyCatalog } from "@/lib/technology-catalog";
import type { DraftPortrait } from "@/lib/admin/profile/portrait-contract";
import { isProfilePortrait, defaultPortrait } from "@/lib/profile-content";
import { type ReviewedVersion } from "@/lib/admin/draft/publication";

import {
  EDITORIAL_OWNER,
  EDITORIAL_REPO,
  type EditorialGitHub,
} from "./github";

import {
  resumeFilename,
  type ResumeLocale,
} from "@/lib/admin/resumes/contract";

const baseBranch = "main";

const descriptions = {
  resumes: {
    title: "content: replace a portfolio resume",
    body: "Substituição de um único currículo autorizada para publicação. Confira o PDF, o idioma e os checks antes do merge manual.",
  },
  copy: {
    path: "content/copy.json",
    title: "content: update portfolio copy",
    body: "Atualização de Textos e contato em PT-BR e EN. Confira os destinos e os checks antes do merge manual.",
  },
  experiences: {
    path: "content/experiences.json",
    title: "content: update portfolio experiences",
    body: "Atualização editorial de Experiências em PT-BR e EN. Confira o diff e os checks antes do merge manual.",
  },
  technologies: {
    path: "content/technologies.json",
    title: "content: update portfolio technologies",
    body: "Atualização editorial do catálogo de Tecnologias. Confira as referências, PT-BR e EN, e os checks antes do merge manual.",
  },
  projects: {
    path: "content/projects.json",
    title: "content: update portfolio projects",
    body: "Atualização editorial de Projetos e Destaques em PT-BR e EN. Confira o catálogo, os filtros e os checks antes do merge manual.",
  },
  seo: {
    path: "content/seo.json",
    title: "content: update portfolio SEO",
    body: "Atualização editorial de SEO em PT-BR e EN. Confira títulos, descrições, imagens e os checks antes do merge manual.",
  },
  profile: {
    path: "content/profile.json",
    title: "content: update portfolio profile",
    body: "Atualização editorial de Perfil e foto em PT-BR e EN. Confira o texto, a imagem e os checks antes do merge manual.",
  },
} as const;

type Section = keyof typeof descriptions;
type Change =
  | { section: "resumes"; locale: ResumeLocale; base64: string }
  | { section: "copy"; file: string }
  | { section: "experiences" | "technologies" | "projects"; file: string }
  | { section: "profile"; file: string; portrait: DraftPortrait | null }
  | { section: "seo"; file: string; images: SeoImage[] };
type ExpectedCommit = {
  section: Section;
  branch: string;
  base: string;
  tree: string;
};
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
  const file = await formatEditorialJson({
    schemaVersion: 1,
    experiences: visible,
  });
  return { status: "ready", file } as const;
}

function formatEditorialJson(value: object) {
  return format(JSON.stringify(value, null, 2), {
    ...prettierConfig,
    trailingComma: "es5",
    parser: "json",
    plugins: [babel, estree],
  });
}

function editorialBranch(
  section: Section,
  { baseSha, revision }: ReviewedVersion
) {
  const key = createHash("sha256")
    .update(`${baseSha}:${revision}`)
    .digest("hex");
  return `editorial/${section}-${key}`;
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

async function editorialFiles(github: EditorialGitHub, change: Change) {
  if (change.section === "resumes") {
    const { sha } = await github.post<{ sha: string }>("/git/blobs", {
      encoding: "base64",
      content: change.base64,
    });
    return [
      {
        path: `public/${resumeFilename(change.locale)}`,
        mode: "100644",
        type: "blob",
        sha: readSha(sha),
      },
    ];
  }
  const content = {
    path: descriptions[change.section].path,
    mode: "100644",
    type: "blob",
    content: change.file,
  };
  if (change.section === "seo") {
    const images = [
      ...new Map(change.images.map((image) => [image.path, image])).values(),
    ];
    if (images.length > 2 || images.some(({ path }) => !isSeoImagePath(path)))
      throw new Error("Invalid SEO assets");
    const files = await Promise.all(
      images.map(async ({ path, base64 }) => {
        const { sha } = await github.post<{ sha: string }>("/git/blobs", {
          encoding: "base64",
          content: base64,
        });
        return {
          path: `public${path}`,
          mode: "100644",
          type: "blob",
          sha: readSha(sha),
        };
      })
    );
    return [content, ...files];
  }
  if (change.section !== "profile" || !change.portrait) return [content];

  const { path, base64 } = change.portrait;
  if (!isProfilePortrait(path) || path === defaultPortrait)
    throw new Error("Invalid profile asset");
  const { sha } = await github.post<{ sha: string }>("/git/blobs", {
    encoding: "base64",
    content: base64,
  });
  return [
    content,
    { path: `public${path}`, mode: "100644", type: "blob", sha: readSha(sha) },
  ];
}

async function prepareCommit(
  github: EditorialGitHub,
  version: ReviewedVersion,
  change: Change
): Promise<ExpectedCommit> {
  const base = await github.get<Commit>(`/git/commits/${version.baseSha}`);
  if (base.sha !== version.baseSha) throw new Error("Unexpected base commit");
  const tree = await github.post<{ sha: string }>("/git/trees", {
    base_tree: readSha(base.tree.sha),
    tree: await editorialFiles(github, change),
  });
  if (tree.sha === base.tree.sha) throw new Error("Empty editorial tree");

  return {
    section: change.section,
    branch: editorialBranch(change.section, version),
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
    message: descriptions[expected.section].title,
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
      title: descriptions[expected.section].title,
      head: expected.branch,
      base: baseBranch,
      draft: true,
      body: descriptions[expected.section].body,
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

async function createEditorialPull(
  github: EditorialGitHub,
  version: ReviewedVersion,
  change: Change,
  confirmSnapshot: () => Promise<void>
) {
  async function confirmCurrent() {
    await confirmSnapshot();
    await currentBase(github, version.baseSha);
  }

  await confirmCurrent();
  const expected = await prepareCommit(github, version, change);
  const previous = await findPull(github, expected);
  if (previous) return verifyPull(github, previous, expected);

  await ensureBranch(github, expected, confirmCurrent);
  const concurrent = await findPull(github, expected);
  if (concurrent) return verifyPull(github, concurrent, expected);

  await confirmCurrent();
  const pull = await openDraftPull(github, expected);
  return verifyPull(github, pull, expected);
}

export function createExperiencePull(
  github: EditorialGitHub,
  version: ReviewedVersion,
  file: string,
  confirmSnapshot: () => Promise<void>
) {
  return createEditorialPull(
    github,
    version,
    { section: "experiences", file },
    confirmSnapshot
  );
}

export function createProfilePull(
  github: EditorialGitHub,
  version: ReviewedVersion,
  change: { file: string; portrait: DraftPortrait | null },
  confirmSnapshot: () => Promise<void>
) {
  return createEditorialPull(
    github,
    version,
    { section: "profile", ...change },
    confirmSnapshot
  );
}

export async function createTechnologyPull(
  github: EditorialGitHub,
  version: ReviewedVersion,
  catalog: TechnologyCatalog,
  confirmSnapshot: () => Promise<void>
) {
  const file = await formatEditorialJson(catalog);
  return createEditorialPull(
    github,
    version,
    { section: "technologies", file },
    confirmSnapshot
  );
}

export async function createProjectPull(
  github: EditorialGitHub,
  version: ReviewedVersion,
  catalog: ProjectCatalog,
  confirmSnapshot: () => Promise<void>
) {
  const file = await formatEditorialJson(catalog);
  return createEditorialPull(
    github,
    version,
    { section: "projects", file },
    confirmSnapshot
  );
}

export async function createCopyPull(
  github: EditorialGitHub,
  version: ReviewedVersion,
  copy: PortfolioCopy,
  confirmSnapshot: () => Promise<void>
) {
  const file = await formatEditorialJson(copy);
  return createEditorialPull(
    github,
    version,
    { section: "copy", file },
    confirmSnapshot
  );
}

export async function createSeoPull(
  github: EditorialGitHub,
  version: ReviewedVersion,
  change: { content: SeoContent; images: SeoImage[] },
  confirmSnapshot: () => Promise<void>
) {
  const file = await formatEditorialJson(change.content);
  return createEditorialPull(
    github,
    version,
    { section: "seo", file, images: change.images },
    confirmSnapshot
  );
}

export function createResumePull(
  github: EditorialGitHub,
  version: ReviewedVersion,
  change: { locale: ResumeLocale; base64: string },
  confirmSnapshot: () => Promise<void>
) {
  return createEditorialPull(
    github,
    version,
    { section: "resumes", ...change },
    confirmSnapshot
  );
}
