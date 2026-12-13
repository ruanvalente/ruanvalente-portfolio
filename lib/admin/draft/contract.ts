import type { ExperienceDraftContent } from "@/lib/experiences";

export const DRAFT_ENDPOINT = "/api/admin/drafts/experiences";
export const DRAFT_BASE_HEADER = "x-portfolio-base-sha";
export const DRAFT_MAX_BYTES = 64 * 1024;

export type DraftSnapshot = {
  revision: string | null;
  baseSha: string;
  updatedAt: string | null;
  content: ExperienceDraftContent;
  persisted: boolean;
};

export type DraftWrite = Pick<DraftSnapshot, "revision" | "baseSha"> &
  (
    | { operation: "save"; content: ExperienceDraftContent }
    | { operation: "discard" }
  );
