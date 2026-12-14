import "server-only";

import { BlobPreconditionFailedError, get, put } from "@vercel/blob";

import { readDraftJson, type draftConfig } from "@/lib/admin/draft/store";
import { readPublishedTechnologies } from "@/lib/published-technologies";
import {
  catalogAllowsNewReferences,
  catalogIndex,
  parseTechnologyCatalog,
  TechnologyCatalogError,
  type TechnologyCatalog,
} from "@/lib/technology-catalog";
import {
  TECHNOLOGY_DRAFT_MAX_BYTES,
  parseTechnologyVersion,
  type TechnologySnapshot,
} from "./contract";

const path = "portfolio-admin/v1/drafts/technologies.json";
type Store = NonNullable<ReturnType<typeof draftConfig>>;
type Save = TechnologySnapshot & { rebase: boolean };

function retainedItems(next: TechnologyCatalog, previous: TechnologyCatalog) {
  const present = new Map(next.items.map((item) => [item.id, item]));
  for (const { id, alias } of previous.items) {
    const item = present.get(id);
    if (!item || item.alias !== alias)
      throw new TechnologyCatalogError(
        "Arquive a tecnologia sem remover seu ID ou referência histórica."
      );
  }
}

export function validateTechnologyChange(
  next: TechnologyCatalog,
  previous: TechnologyCatalog,
  published = readPublishedTechnologies()
) {
  retainedItems(next, previous);
  retainedItems(next, published);
  const publishedIds = new Set(published.items.map((item) => item.id));
  if (next.items.some(({ id, alias }) => alias && !publishedIds.has(id)))
    throw new TechnologyCatalogError(
      "Novos itens não podem criar aliases legados."
    );
  const index = catalogIndex(next.items);
  const check = (refs: string[], old: string[]) => {
    if (!catalogAllowsNewReferences(refs, old, index))
      throw new TechnologyCatalogError(
        "Tecnologias arquivadas só permanecem em usos existentes."
      );
  };
  check(next.featured, previous.featured);
  const before = new Map(
    previous.categories.map(({ id, items }) => [id, items])
  );
  for (const { id, items } of next.categories)
    check(items, before.get(id) ?? []);
}

async function load({ token }: Store) {
  const blob = await get(path, {
    token,
    access: "private",
    useCache: false,
    abortSignal: AbortSignal.timeout(4_000),
  });
  if (!blob) return null;
  if (blob.statusCode !== 200 || !blob.blob.etag)
    throw new Error("Technology draft unavailable");
  const input = await readDraftJson(blob.stream, TECHNOLOGY_DRAFT_MAX_BYTES);
  const version = parseTechnologyVersion(input);
  if (!version?.revision) throw new Error("Invalid stored technology revision");
  const catalog = parseTechnologyCatalog((input as TechnologySnapshot).catalog);
  return { etag: blob.blob.etag, snapshot: { ...version, catalog } };
}

function fallback(baseSha: string): TechnologySnapshot {
  return { baseSha, revision: null, catalog: readPublishedTechnologies() };
}

export async function readTechnologyDraft(config: Store) {
  return (await load(config))?.snapshot ?? fallback(config.baseSha);
}

export function parseTechnologyWrite(input: unknown): Save {
  const version = parseTechnologyVersion(input);
  if (!version) throw new TechnologyCatalogError("Revisão inválida.");
  const { catalog, rebase } = input as { catalog: unknown; rebase?: unknown };
  return {
    ...version,
    catalog: parseTechnologyCatalog(catalog),
    rebase: rebase === true,
  };
}

export async function saveTechnologyDraft(config: Store, change: Save) {
  const current = await load(config);
  const previous = current?.snapshot ?? fallback(config.baseSha);
  if (
    change.revision !== previous.revision ||
    change.baseSha !== config.baseSha ||
    (previous.baseSha !== config.baseSha && !change.rebase)
  )
    return null;
  validateTechnologyChange(change.catalog, previous.catalog);
  const snapshot = {
    baseSha: config.baseSha,
    revision: crypto.randomUUID(),
    catalog: change.catalog,
  };
  try {
    await put(path, JSON.stringify(snapshot), {
      token: config.token,
      access: "private",
      contentType: "application/json",
      addRandomSuffix: false,
      ...(current
        ? { allowOverwrite: true, ifMatch: current.etag }
        : { allowOverwrite: false }),
      abortSignal: AbortSignal.timeout(4_000),
    });
  } catch (error) {
    if (error instanceof BlobPreconditionFailedError) return null;
    if (!current && (await load(config))) return null;
    throw error;
  }
  return snapshot;
}
