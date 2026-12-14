import type { TechnologyCatalog } from "@/lib/technology-catalog";
import { isGitSha } from "@/lib/admin/publish/review-contract";

export const TECHNOLOGY_DRAFT_ENDPOINT = "/api/admin/drafts/technologies";
export const TECHNOLOGY_PUBLISH_ENDPOINT = "/api/admin/publish/technologies";
export const TECHNOLOGY_DRAFT_MAX_BYTES = 96 * 1024;

export type TechnologySnapshot = {
  baseSha: string;
  revision: string | null;
  catalog: TechnologyCatalog;
};

export function isTechnologyRevision(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(value)
  );
}

export function parseTechnologyVersion(input: unknown) {
  const value = input as Partial<TechnologySnapshot> | null;
  if (!isGitSha(value?.baseSha)) return null;
  if (value.revision !== null && !isTechnologyRevision(value.revision))
    return null;
  return { baseSha: value.baseSha, revision: value.revision };
}
