import "server-only";

import { cache } from "react";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";

import { adminAuthForHost, hasAdminSession } from "./auth";
import { ADMIN_PATH } from "./config";

export const readAdminAccess = cache(async () => {
  const admin = adminAuthForHost(await headers());
  if (!admin) return "unavailable";
  return (await hasAdminSession(admin)) ? "owner" : "guest";
});

export async function requireAdminOwner() {
  const access = await readAdminAccess();
  if (access === "unavailable") notFound();
  if (access === "guest") redirect(ADMIN_PATH);
}
