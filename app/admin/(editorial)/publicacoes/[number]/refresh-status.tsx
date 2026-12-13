"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";

export function RefreshStatus() {
  const router = useRouter();
  const [pending, begin] = useTransition();
  return (
    <Button
      type="button"
      variant="outline"
      className="min-h-11 w-full sm:w-auto"
      aria-disabled={pending}
      onClick={() => {
        if (!pending) begin(() => router.refresh());
      }}
    >
      <RefreshCw aria-hidden="true" />
      {pending ? "Atualizando status…" : "Atualizar status"}
    </Button>
  );
}
