import { isGitSha } from "@/lib/admin/publish/review-contract";
import type { PortfolioCopy } from "@/lib/copy-content";

export const COPY_DRAFT_ENDPOINT = "/api/admin/drafts/copy";
export const COPY_PUBLISH_ENDPOINT = "/api/admin/publish/copy";
export const COPY_DRAFT_MAX_BYTES = 48 * 1024;

export type CopySnapshot = {
  baseSha: string;
  revision: string | null;
  copy: PortfolioCopy;
};

export function isCopyRevision(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(value)
  );
}

export function parseCopyVersion(input: unknown) {
  const version = input as Partial<CopySnapshot> | null;
  if (!isGitSha(version?.baseSha)) return null;
  if (version.revision !== null && !isCopyRevision(version.revision))
    return null;
  return { baseSha: version.baseSha, revision: version.revision };
}
