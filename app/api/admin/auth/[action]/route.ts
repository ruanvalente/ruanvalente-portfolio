import { adminAuthForHost, hasAdminSession } from "@/lib/admin/auth";
import { ADMIN_PATH, adminHeaders } from "@/lib/admin/config";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ action: string }> }
) {
  const { action } = await params;
  const admin = adminAuthForHost(request.headers);
  if (!admin || (action !== "login" && action !== "logout")) {
    return new Response(null, { status: 404, headers: adminHeaders() });
  }
  if (request.headers.get("origin") !== admin.origin) {
    return new Response(null, { status: 403, headers: adminHeaders() });
  }

  const fallback = new URL(ADMIN_PATH, admin.origin);
  if (action === "logout") {
    if (!(await hasAdminSession(admin))) {
      return new Response(null, { status: 401, headers: adminHeaders() });
    }
    await admin.instance.signOut({ redirect: false, redirectTo: ADMIN_PATH });
    return new Response(null, {
      status: 303,
      headers: { ...adminHeaders(), Location: fallback.href },
    });
  }

  try {
    const result: unknown = await admin.instance.signIn("github", {
      redirect: false,
      redirectTo: ADMIN_PATH,
    });
    if (typeof result === "string") {
      const url = new URL(result);
      if (
        url.origin === "https://github.com" &&
        url.pathname === "/login/oauth/authorize"
      ) {
        return new Response(null, {
          status: 303,
          headers: { ...adminHeaders(), Location: url.href },
        });
      }
    }
  } catch {
    console.error("[admin-auth] Could not start GitHub sign-in");
  }
  fallback.searchParams.set("error", "SignIn");
  return new Response(null, {
    status: 303,
    headers: { ...adminHeaders(), Location: fallback.href },
  });
}
