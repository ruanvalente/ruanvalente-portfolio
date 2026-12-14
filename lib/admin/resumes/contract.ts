import { getResumePath } from "@/lib/getResume";
import { isGitSha } from "@/lib/admin/publish/review-contract";

export const resumeLocales = ["pt-BR", "en"] as const;
export type ResumeLocale = (typeof resumeLocales)[number];
export type ResumeSnapshot = {
  locale: ResumeLocale;
  baseSha: string;
  revision: string | null;
  size: number | null;
};

export const RESUME_MAX_BYTES = 3 * 1024 * 1024;
export const RESUME_TYPE = "application/pdf";

export function isResumeLocale(locale: string): locale is ResumeLocale {
  return locale === "pt-BR" || locale === "en";
}

export function resumeFilename(locale: ResumeLocale) {
  return getResumePath(locale).slice(1);
}

export function resumeDraftEndpoint(locale: ResumeLocale) {
  return `/api/admin/drafts/resumes/${locale}`;
}

export function resumePublishEndpoint(locale: ResumeLocale) {
  return `/api/admin/publish/resumes/${locale}`;
}

export function resumeVersion(baseSha: unknown, revision: unknown) {
  if (!isGitSha(baseSha)) return null;
  if (
    revision !== null &&
    (typeof revision !== "string" ||
      !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(revision))
  )
    return null;
  return { baseSha, revision };
}
