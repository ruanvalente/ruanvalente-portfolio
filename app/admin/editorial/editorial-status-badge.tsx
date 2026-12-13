import { LockKeyhole } from "lucide-react";

import { Badge } from "@/components/ui/badge";

const statuses = {
  draft: { label: "Rascunho", variant: "secondary" },
  published: { label: "Publicado", variant: "outline" },
  private: { label: "Privada", variant: "secondary" },
} as const;

export function EditorialStatusBadge({
  status,
}: {
  status: keyof typeof statuses;
}) {
  const { label, variant } = statuses[status];

  return (
    <Badge variant={variant} className="w-fit max-w-full gap-1.5 wrap-anywhere">
      {status === "private" ? (
        <LockKeyhole className="size-3 shrink-0" aria-hidden="true" />
      ) : null}
      {label}
    </Badge>
  );
}
