import { renderToStaticMarkup } from "react-dom/server";

import { EditorialActions } from "@/app/admin/editorial/editorial-actions";
import { EditorialField } from "@/app/admin/editorial/editorial-field";
import { EditorialLanguage } from "@/app/admin/editorial/editorial-language";
import { EditorialStatusBadge } from "@/app/admin/editorial/editorial-status-badge";
import { Card, CardContent } from "@/components/ui/card";

export type EditorialExample = "normal" | "pending" | "error" | "preview";

const ignore = () => {};

export function editorialExample(
  example: EditorialExample,
  advance: "preview" | "review"
) {
  const pending = example === "pending";
  const error = example === "error";
  const preview = example === "preview";
  const opening = preview ? "Prévia privada" : "Editar experiência";

  return renderToStaticMarkup(
    <main style={{ maxWidth: 720, margin: "0 auto", padding: "24px 16px" }}>
      <p className="mb-2 text-sm text-muted-foreground">
        Painel editorial · Exemplo de QA
      </p>
      <Card className="min-w-0 rounded-xl">
        <CardContent className="space-y-4 p-[16px] sm:p-6">
          <header className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-xl font-semibold wrap-anywhere">{opening}</h1>
            <EditorialStatusBadge status={preview ? "private" : "draft"} />
          </header>
          {preview ? (
            <p className="text-sm">Só você está vendo esta versão.</p>
          ) : (
            <>
              <EditorialField label="Empresa">
                {(control) => (
                  <input {...control} defaultValue="Estúdio Horizonte" />
                )}
              </EditorialField>
              <EditorialLanguage
                language="pt-BR"
                complete={{ "pt-BR": true, en: false }}
                onChange={ignore}
              />
              <EditorialField
                label="Cargo"
                hint="Use o cargo no idioma selecionado."
                error={error ? "Escreva o cargo em português." : undefined}
              >
                {(control) => (
                  <input
                    {...control}
                    defaultValue={error ? "" : "Engenheiro Frontend"}
                  />
                )}
              </EditorialField>
              <EditorialField label="Descrição">
                {(control) => (
                  <textarea
                    {...control}
                    rows={2}
                    defaultValue="Melhorei os fluxos de edição em parceria com o time de produto."
                  />
                )}
              </EditorialField>
              <EditorialField
                label="Tecnologias"
                hint="Separe os nomes por vírgula."
              >
                {(control) => (
                  <input {...control} defaultValue="React, TypeScript" />
                )}
              </EditorialField>
            </>
          )}
          <EditorialActions
            advance={advance}
            onAdvance={ignore}
            advanceDisabled={error}
            onSave={preview ? undefined : ignore}
            pending={pending}
            notice={
              preview ? undefined : "O site publicado continua sem alterações."
            }
            error={
              error
                ? "Não foi possível salvar. Confira o cargo e tente novamente."
                : undefined
            }
          />
        </CardContent>
      </Card>
      <div
        className="mt-3 flex flex-wrap gap-2"
        aria-label="Exemplos de status"
      >
        <EditorialStatusBadge status="draft" />
        <EditorialStatusBadge status="published" />
        <EditorialStatusBadge status="private" />
      </div>
    </main>
  );
}
