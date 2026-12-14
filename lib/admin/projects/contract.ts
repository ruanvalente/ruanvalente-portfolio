import { isGitSha } from "@/lib/admin/publish/review-contract";
import type { ProjectCatalog } from "@/lib/project-catalog";

export const PROJECT_DRAFT_ENDPOINT = "/api/admin/drafts/projects";
export const PROJECT_PUBLISH_ENDPOINT = "/api/admin/publish/projects";
export const PROJECT_DRAFT_MAX_BYTES = 192 * 1024;

export type ProjectSnapshot = {
  baseSha: string;
  revision: string | null;
  catalog: ProjectCatalog;
};

export function isProjectRevision(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(value)
  );
}

export function parseProjectVersion(input: unknown) {
  const value = input as Partial<ProjectSnapshot> | null;
  if (!isGitSha(value?.baseSha)) return null;
  if (value.revision !== null && !isProjectRevision(value.revision))
    return null;
  return { baseSha: value.baseSha, revision: value.revision };
}
