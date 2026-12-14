import { adminAuthForHost, hasAdminSession } from "@/lib/admin/auth";
import { adminHeaders } from "@/lib/admin/config";
import { editorialJsonReply as reply } from "@/lib/admin/draft/json-request";
import { draftConfig } from "@/lib/admin/draft/store";
import {
  isResumeLocale,
  resumeFilename,
  resumeVersion,
  RESUME_TYPE,
} from "@/lib/admin/resumes/contract";
import { readPdfRequest, ResumePdfError } from "@/lib/admin/resumes/pdf";
import {
  readResumeRevision,
  writeResumeDraft,
} from "@/lib/admin/resumes/store";

type Context = RouteContext<"/api/admin/drafts/resumes/[locale]">;

async function access(request: Request, context: Context) {
  const { locale } = await context.params;
  const admin = adminAuthForHost(request.headers);
  if (!admin || !isResumeLocale(locale)) return reply("not-found", 404);
  if (
    request.method !== "GET" &&
    request.headers.get("origin") !== admin.origin
  )
    return reply("origin-denied", 403);
  if (!(await hasAdminSession(admin))) return reply("unauthorized", 401);
  const store = draftConfig();
  return store ? { locale, store } : reply("unavailable", 503);
}

export async function GET(request: Request, context: Context) {
  try {
    const owner = await access(request, context);
    if (owner instanceof Response) return owner;
    const { locale, store } = owner;
    const url = new URL(request.url);
    const version = resumeVersion(
      store.baseSha,
      url.searchParams.get("revision")
    );
    if (!version?.revision) return reply("not-found", 404);
    const saved = await readResumeRevision(store, locale, version.revision);
    if (!saved) return reply("not-found", 404);
    const bytes = Buffer.from(saved.base64, "base64");
    return new Response(new Uint8Array(bytes), {
      headers: {
        ...adminHeaders(),
        "Content-Type": RESUME_TYPE,
        "Content-Disposition": `attachment; filename="${resumeFilename(locale)}"`,
        "Content-Security-Policy": "sandbox; default-src 'none'",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return reply("unavailable", 503);
  }
}

async function write(request: Request, context: Context, discard: boolean) {
  try {
    const owner = await access(request, context);
    if (owner instanceof Response) return owner;
    const { locale, store } = owner;
    const version = resumeVersion(
      request.headers.get("x-resume-base"),
      request.headers.get("x-resume-revision")
    );
    if (!version) return reply("invalid", 400);
    if (version.baseSha !== store.baseSha) return reply("base-changed", 409);
    const bytes = discard ? null : await readPdfRequest(request);
    const snapshot = await writeResumeDraft(store, locale, version, bytes);
    return snapshot
      ? Response.json(snapshot, { headers: adminHeaders() })
      : reply("revision-changed", 409);
  } catch (error) {
    if (error instanceof ResumePdfError)
      return reply(error.reason, error.reason === "size" ? 413 : 422);
    return reply("unavailable", 503);
  }
}

export function PUT(request: Request, context: Context) {
  return write(request, context, false);
}

export function DELETE(request: Request, context: Context) {
  return write(request, context, true);
}
