import type { ReactNode } from "react";
import { LockKeyhole } from "lucide-react";

import { ADMIN_PUBLICATIONS_PATH } from "@/lib/admin/config";

import { AdminHeader } from "../../admin-header";
import { AdminNavigation } from "../../admin-navigation";

export function PublicationShell({
  children,
  detail = false,
}: {
  children: ReactNode;
  detail?: boolean;
}) {
  return (
    <div lang="pt-BR" className="min-h-dvh bg-surface text-foreground">
      <AdminHeader
        section="publications"
        backHref={detail ? ADMIN_PUBLICATIONS_PATH : undefined}
      />
      <div className="mx-auto grid max-w-[1500px] lg:min-h-[calc(100dvh-4rem)] lg:grid-cols-[15rem_minmax(0,1fr)]">
        <aside className="hidden flex-col justify-between gap-8 border-r border-border/60 bg-background p-4 lg:flex">
          <AdminNavigation section="publications" />
          <p className="flex items-center gap-2 border-t border-border/60 px-2 pt-4 text-sm text-muted-foreground">
            <LockKeyhole aria-hidden="true" className="size-4" />
            Acesso restrito
          </p>
        </aside>
        <main className="mx-auto w-full min-w-0 max-w-5xl space-y-5 p-4 wrap-anywhere sm:p-7">
          {children}
        </main>
      </div>
    </div>
  );
}
