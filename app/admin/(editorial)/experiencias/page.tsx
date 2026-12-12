import { ChevronRight } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { requireAdminOwner } from "@/lib/admin/access";
import { DraftPanel } from "../../draft-panel";

export default async function AdminExperiencesPage() {
  await requireAdminOwner();

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 px-[16px] py-5 sm:px-6 sm:py-7">
      <div className="space-y-2">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium text-muted-foreground">
          <span>Conteúdo</span>
          <ChevronRight aria-hidden="true" className="size-3.5 shrink-0" />
          <span>Experiências</span>
        </p>
        <h1 className="text-2xl font-semibold tracking-tight wrap-anywhere max-[360px]:text-xl sm:text-4xl">
          Experiências
        </h1>
        <p className="text-sm text-muted-foreground sm:text-base">
          Edite sua trajetória sem alterar o site publicado.
        </p>
      </div>
      <Card className="min-w-0 max-w-2xl rounded-xl">
        <CardContent className="p-[16px] sm:p-6">
          <DraftPanel />
        </CardContent>
      </Card>
    </div>
  );
}
