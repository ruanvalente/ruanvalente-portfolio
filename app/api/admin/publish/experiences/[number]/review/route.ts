import { adminAuthForHost, hasAdminSession } from "@/lib/admin/auth";
import { adminHeaders } from "@/lib/admin/config";
import { readCodexReview } from "@/lib/admin/publish/codex-review";
import {
  publisherConfig,
  withEditorialGitHub,
} from "@/lib/admin/publish/github";
import { isGitHubNumber } from "@/lib/admin/publish/review-contract";

function reply(error: string, status: number) {
  return Response.json({ error }, { status, headers: adminHeaders() });
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ number: string }> }
) {
  try {
    const admin = adminAuthForHost(request.headers);
    if (!admin) return reply("not-found", 404);
    if (!(await hasAdminSession(admin))) return reply("unauthorized", 401);

    const { number } = await params;
    if (!/^\d+$/.test(number) || !isGitHubNumber(Number(number))) {
      return reply("not-found", 404);
    }
    const config = publisherConfig();
    if (!config) return reply("unavailable", 503);

    const review = await withEditorialGitHub(
      config,
      (github) => readCodexReview(github, Number(number)),
      "review"
    );
    if (!review) return reply("not-found", 404);
    return Response.json(review, { headers: adminHeaders() });
  } catch {
    return reply("unavailable", 503);
  }
}
