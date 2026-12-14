import { isGitSha } from "@/lib/admin/publish/review-contract";
import type { SeoContent, SeoImage } from "@/lib/seo-content";
import type { Language } from "@/types";

export const SEO_DRAFT_ENDPOINT = "/api/admin/drafts/seo";
export const SEO_PUBLISH_ENDPOINT = "/api/admin/publish/seo";
export type SeoSnapshot = {
  baseSha: string;
  revision: string | null;
  content: SeoContent;
  images: Partial<Record<Language, SeoImage>>;
};
export function isSeoRevision(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(value)
  );
}
export function seoVersion(baseSha: unknown, revision: unknown) {
  if (!isGitSha(baseSha) || (revision !== null && !isSeoRevision(revision)))
    return null;
  return { baseSha, revision };
}
