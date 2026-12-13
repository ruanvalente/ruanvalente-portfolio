import { adminAuthForHost, hasAdminSession } from "@/lib/admin/auth";
import { adminHeaders } from "@/lib/admin/config";
import { draftConfig } from "@/lib/admin/draft/store";
import { saveProfileDraft } from "@/lib/admin/profile/drafts";
import { ProfilePortraitError } from "@/lib/admin/profile/portrait";
import { readProfileForm } from "@/lib/admin/profile/read-form";

function reply(status: string, code: number) {
  return Response.json({ status }, { status: code, headers: adminHeaders() });
}

type ProfileForm = Awaited<ReturnType<typeof readProfileForm>>;

async function validatedForm(
  request: Request
): Promise<ProfileForm | Response> {
  try {
    return await readProfileForm(request);
  } catch (error) {
    if (error instanceof ProfilePortraitError) {
      return reply(error.code, error.code === "size" ? 413 : 422);
    }
    return reply("invalid", 400);
  }
}

export async function PUT(request: Request) {
  try {
    const admin = adminAuthForHost(request.headers);
    if (!admin) return reply("not-found", 404);
    if (request.headers.get("origin") !== admin.origin)
      return reply("origin-denied", 403);
    if (!(await hasAdminSession(admin))) return reply("unauthorized", 401);
    const config = draftConfig();
    if (!config) return reply("unavailable", 503);

    const parsed = await validatedForm(request);
    if (parsed instanceof Response) return parsed;
    const snapshot = await saveProfileDraft(config, parsed);
    if (!snapshot) return reply("conflict", 409);

    return Response.json(snapshot, { headers: adminHeaders() });
  } catch {
    return reply("unavailable", 503);
  }
}
