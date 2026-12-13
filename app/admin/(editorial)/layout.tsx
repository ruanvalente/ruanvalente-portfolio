import type { ReactNode } from "react";

import { requireAdminOwner } from "@/lib/admin/access";

export default async function EditorialLayout({
  children,
}: {
  children: ReactNode;
}) {
  await requireAdminOwner();
  return children;
}
