import type { ReactNode } from "react";
import { LockKeyhole } from "lucide-react";

import { requireAdminOwner } from "@/lib/admin/access";
import { AdminHeader } from "../admin-header";
import { AdminNavigation } from "../admin-navigation";

export default async function EditorialLayout({
  children,
}: {
  children: ReactNode;
}) {
  await requireAdminOwner();

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main-content"
        className="sr-only z-50 rounded-md bg-card px-4 py-3 focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Ir para o conteúdo
      </a>
      <AdminHeader />
      <div className="grid flex-1 lg:grid-cols-[13rem_minmax(0,1fr)]">
        <aside className="hidden flex-col gap-8 border-r border-border/60 p-4 lg:flex">
          <AdminNavigation />
          <p className="mt-auto flex items-center gap-2 border-t border-border/60 pt-4 text-sm text-muted-foreground">
            <LockKeyhole aria-hidden="true" className="size-4 shrink-0" />
            Acesso restrito
          </p>
        </aside>
        <main id="main-content" tabIndex={-1} className="min-w-0">
          {children}
        </main>
      </div>
    </div>
  );
}
