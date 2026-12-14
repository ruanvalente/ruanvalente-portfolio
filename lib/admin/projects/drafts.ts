import "server-only";

import { BlobPreconditionFailedError, get, put } from "@vercel/blob";

import { readDraftJson, type draftConfig } from "@/lib/admin/draft/store";
import {
  parseProjectCatalog,
  ProjectCatalogError,
  type ProjectCatalog,
} from "@/lib/project-catalog";
import { readPublishedProjects } from "@/lib/published-projects";
import { readPublishedTechnologies } from "@/lib/published-technologies";

import {
  PROJECT_DRAFT_MAX_BYTES,
  parseProjectVersion,
  type ProjectSnapshot,
} from "./contract";

export type ProjectStore = NonNullable<ReturnType<typeof draftConfig>>;
type Save = ProjectSnapshot & { rebase: boolean };
const pathname = "portfolio-admin/v1/drafts/projects.json";
const timeout = () => AbortSignal.timeout(4_000);

export function validateProjectChanges(
  next: ProjectCatalog,
  published = readPublishedProjects()
) {
  const ids = new Set(next.projects.map((project) => project.id));
  if (published.projects.some(({ id }) => !ids.has(id)))
    throw new ProjectCatalogError(
      "Oculte projetos publicados em vez de remover seus identificadores."
    );

  const technologies = new Map(
    readPublishedTechnologies().items.map((item) => [item.id, item])
  );
  const old = new Map(
    published.projects.map(({ id, technologies }) => [
      id,
      new Set(technologies),
    ])
  );
  for (const project of next.projects) {
    const previous = old.get(project.id);
    const invalid = project.technologies.some((key) => {
      const item = technologies.get(key);
      return !item || (item.archived && !previous?.has(key));
    });
    if (invalid)
      throw new ProjectCatalogError(
        "Use tecnologias ativas para novas referências; itens arquivados só ficam em usos existentes."
      );
  }
}

async function load({ token }: ProjectStore) {
  const result = await get(pathname, {
    token,
    access: "private",
    useCache: false,
    abortSignal: timeout(),
  });
  if (!result) return null;
  if (result.statusCode !== 200 || !result.blob.etag)
    throw new Error("Project draft unavailable");
  const input = await readDraftJson(result.stream, PROJECT_DRAFT_MAX_BYTES);
  const version = parseProjectVersion(input);
  if (!version?.revision) throw new Error("Invalid project revision");
  const catalog = parseProjectCatalog((input as ProjectSnapshot).catalog, true);
  return { etag: result.blob.etag, snapshot: { ...version, catalog } };
}

function fallback(baseSha: string): ProjectSnapshot {
  return { baseSha, revision: null, catalog: readPublishedProjects() };
}

export async function readProjectDraft(config: ProjectStore) {
  return (await load(config))?.snapshot ?? fallback(config.baseSha);
}

export function parseProjectWrite(input: unknown): Save {
  const version = parseProjectVersion(input);
  if (!version) throw new ProjectCatalogError("Revisão inválida.");
  const { catalog, rebase } = input as { catalog: unknown; rebase?: unknown };
  return {
    ...version,
    catalog: parseProjectCatalog(catalog, true),
    rebase: rebase === true,
  };
}

function reconcilePublishedAdditions(
  submitted: ProjectCatalog,
  before: ProjectCatalog,
  published: ProjectCatalog
) {
  const known = new Set(before.projects.map(({ id }) => id));
  const additions = published.projects.filter(({ id }) => !known.has(id));
  if (!additions.length) return submitted;

  const added = new Set(additions.map(({ id }) => id));
  return parseProjectCatalog(
    {
      ...submitted,
      projects: [
        ...submitted.projects.filter(({ id }) => !added.has(id)),
        ...additions,
      ],
      featured: [
        ...submitted.featured.filter((id) => !added.has(id)),
        ...published.featured.filter((id) => added.has(id)),
      ],
    },
    true
  );
}

export async function saveProjectDraft(config: ProjectStore, change: Save) {
  const current = await load(config);
  const before = current?.snapshot ?? fallback(config.baseSha);
  const stale = before.baseSha !== config.baseSha;
  if (
    change.revision !== before.revision ||
    change.baseSha !== config.baseSha ||
    (stale && !change.rebase)
  )
    return null;

  const published = readPublishedProjects();
  const catalog = stale
    ? reconcilePublishedAdditions(change.catalog, before.catalog, published)
    : change.catalog;
  validateProjectChanges(catalog, published);
  const snapshot = {
    baseSha: config.baseSha,
    revision: crypto.randomUUID(),
    catalog,
  };

  const body = JSON.stringify(snapshot);
  if (new TextEncoder().encode(body).byteLength > PROJECT_DRAFT_MAX_BYTES)
    throw new ProjectCatalogError(
      "O rascunho atualizado excede o limite de armazenamento."
    );

  try {
    await put(pathname, body, {
      token: config.token,
      access: "private",
      contentType: "application/json",
      addRandomSuffix: false,
      ...(current
        ? { allowOverwrite: true, ifMatch: current.etag }
        : { allowOverwrite: false }),
      abortSignal: timeout(),
    });
  } catch (error) {
    if (
      error instanceof BlobPreconditionFailedError ||
      (!current && (await load(config)))
    )
      return null;
    throw error;
  }

  return snapshot;
}
