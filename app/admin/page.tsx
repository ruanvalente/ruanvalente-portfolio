import { notFound, redirect } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { readAdminAccess } from "@/lib/admin/access";
import { ADMIN_AUTH_PATH, ADMIN_EXPERIENCES_PATH } from "@/lib/admin/config";
import { LANGUAGE_PATHS } from "@/lib/locale";

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[] }>;
}) {
  const access = await readAdminAccess();
  if (access === "unavailable") notFound();
  if (access === "owner") redirect(ADMIN_EXPERIENCES_PATH);
  const { error } = await searchParams;

  return (
    <main
      id="main-content"
      lang="pt-BR"
      className="mx-auto flex min-h-dvh w-full max-w-lg flex-col justify-center px-4 py-8"
    >
      <Card className="rounded-2xl">
        <CardHeader className="gap-2">
          <p className="text-sm font-medium text-muted-foreground">
            Área administrativa
          </p>
          <h1 className="text-2xl font-semibold">Painel do portfólio</h1>
          <p className="text-sm text-muted-foreground">
            Entre com a conta GitHub autorizada.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          {error ? (
            <p role="alert" className="text-sm">
              {error === "AccessDenied"
                ? "Esta conta GitHub não tem acesso ao painel."
                : "Não foi possível entrar. Tente novamente."}
            </p>
          ) : null}
          <form method="post" action={`${ADMIN_AUTH_PATH}/login`}>
            <Button type="submit">Entrar com GitHub</Button>
          </form>
          <Button asChild variant="link" className="px-0 underline">
            <a href={LANGUAGE_PATHS["pt-BR"]}>Voltar ao portfólio</a>
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
