import { adminHeaders } from "@/lib/admin/config";
import {
  authorizeEditorialJsonWrite,
  editorialJsonReply as reply,
} from "@/lib/admin/draft/json-request";
import { draftConfig, readDraftJson } from "@/lib/admin/draft/store";
import {
  createResumePull,
  PublicationConflict,
} from "@/lib/admin/publish/content-pr";
import {
  publisherConfig,
  withEditorialGitHub,
} from "@/lib/admin/publish/github";
import { isResumeLocale, resumeVersion } from "@/lib/admin/resumes/contract";
import { ResumePdfError, validatePdf } from "@/lib/admin/resumes/pdf";
import { readResumeRevision } from "@/lib/admin/resumes/store";

async function confirmedVersion(request: Request) {
  try {
    const input = (await readDraftJson(request.body, 512)) as Record<
      string,
      unknown
    > | null;
    if (input?.confirmed !== true || Object.keys(input).length !== 3)
      return null;
    const version = resumeVersion(input.baseSha, input.revision);
    return version?.revision
      ? { ...version, revision: version.revision }
      : null;
  } catch {
    return null;
  }
}

export async function POST(
  request: Request,
  context: RouteContext<"/api/admin/publish/resumes/[locale]">
) {
  try {
    const denied = await authorizeEditorialJsonWrite(request);
    if (denied) return denied;
    const { locale } = await context.params;
    if (!isResumeLocale(locale)) return reply("not-found", 404);
    const store = draftConfig();
    const publisher = publisherConfig();
    if (!store || !publisher) return reply("unavailable", 503);
    const version = await confirmedVersion(request);
    if (!version) return reply("invalid", 400);
    if (version.baseSha !== store.baseSha) return reply("base-changed", 409);
    const current = async () => {
      const snapshot = await readResumeRevision(
        store,
        locale,
        version.revision
      );
      if (!snapshot || snapshot.baseSha !== version.baseSha)
        throw new PublicationConflict("revision-changed");
      return snapshot;
    };
    const { base64 } = await current();
    await validatePdf(Buffer.from(base64, "base64"));
    const pr = await withEditorialGitHub(publisher, (github) =>
      createResumePull(github, version, { locale, base64 }, async () => {
        await current();
      })
    );
    return Response.json(pr, { headers: adminHeaders() });
  } catch (error) {
    if (error instanceof PublicationConflict) return reply(error.reason, 409);
    if (error instanceof ResumePdfError) return reply("invalid", 422);
    return reply("unavailable", 503);
  }
}
