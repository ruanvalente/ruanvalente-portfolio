import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { adminAuthForHost, hasAdminSession } from "@/lib/admin/auth";
import { ADMIN_AUTH_PATH } from "@/lib/admin/config";
import { LANGUAGE_PATHS } from "@/lib/locale";

import { DraftPanel } from "./draft-panel";

export const metadata: Metadata = {
  title: "Painel do portfólio",
  description: null,
  keywords: null,
  robots: { index: false, follow: false },
  alternates: null,
  openGraph: null,
  twitter: null,
};

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[] }>;
}) {
  const admin = adminAuthForHost(await headers());
  if (!admin) notFound();

  const signedIn = await hasAdminSession(admin);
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
            {signedIn
              ? "Você está conectado."
              : "Entre com a conta GitHub autorizada."}
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          {!signedIn && error && (
            <p role="alert" className="text-sm">
              {error === "AccessDenied"
                ? "Esta conta GitHub não tem acesso ao painel."
                : "Não foi possível entrar. Tente novamente."}
            </p>
          )}
          <form
            method="post"
            action={`${ADMIN_AUTH_PATH}/${signedIn ? "logout" : "login"}`}
          >
            <Button type="submit" variant={signedIn ? "outline" : "default"}>
              {signedIn ? "Sair" : "Entrar com GitHub"}
            </Button>
          </form>
          {signedIn && <DraftPanel />}
          <Button asChild variant="link" className="px-0 underline">
            <a href={LANGUAGE_PATHS["pt-BR"]}>Voltar ao portfólio</a>
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
