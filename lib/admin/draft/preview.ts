import type { ResolvedTheme } from "@/lib/theme";
import type { Language } from "@/types";

import type { DraftSnapshot } from "./contract";

export const EXPERIENCE_PREVIEW_PATH = "/admin/experiencias/previa";

type PreviewVersion = Pick<DraftSnapshot, "revision" | "baseSha">;

export function experiencePreviewHref(
  { revision, baseSha }: PreviewVersion,
  lang: Language,
  theme: ResolvedTheme
) {
  const query = new URLSearchParams({
    revision: revision ?? "base",
    base: baseSha,
    lang,
    theme,
  });
  return `${EXPERIENCE_PREVIEW_PATH}?${query}`;
}

export function isPreviewVersion(
  query: Record<string, string | string[] | undefined>,
  { revision, baseSha }: PreviewVersion
) {
  return query.revision === (revision ?? "base") && query.base === baseSha;
}
