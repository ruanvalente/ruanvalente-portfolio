"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ADMIN_SEO_PATH } from "@/lib/admin/config";
import { PROFILE_ACCEPTED_IMAGES } from "@/lib/admin/profile/portrait-contract";
import type { SeoSnapshot } from "@/lib/admin/seo/contract";
import { seoComplete, seoLimits } from "@/lib/seo-content";
import type { Language } from "@/types";

import { EditorialField } from "../editorial/editorial-field";
import { EditorialLanguage } from "../editorial/editorial-language";
import { useSeoDraft } from "./use-seo-draft";

type Draft = ReturnType<typeof useSeoDraft>;

function SeoFields({ draft, language }: { draft: Draft; language: Language }) {
  const copy = draft.content[language];
  const pendingForThisLanguage = draft.media?.language === language;
  const hasOtherUpload = Boolean(draft.media && !pendingForThisLanguage);
  const hasImage = pendingForThisLanguage
    ? Boolean(draft.media?.file)
    : Boolean(copy.image);
  return (
    <Card className="min-w-0">
      <CardContent className="min-w-0 space-y-4 p-4 sm:p-6">
        <EditorialField
          label="Título da página"
          hint={`Até ${seoLimits.title} caracteres.`}
        >
          {(control) => (
            <input
              {...control}
              value={copy.title}
              maxLength={seoLimits.title}
              onChange={(event) =>
                draft.edit(language, "title", event.target.value)
              }
            />
          )}
        </EditorialField>
        <EditorialField
          label="Descrição da página"
          hint={`Até ${seoLimits.description} caracteres.`}
        >
          {(control) => (
            <textarea
              {...control}
              rows={3}
              value={copy.description}
              maxLength={seoLimits.description}
              onChange={(event) =>
                draft.edit(language, "description", event.target.value)
              }
            />
          )}
        </EditorialField>
        <EditorialField
          label="Imagem de compartilhamento"
          hint="JPEG, PNG ou WebP, até 2 MB. Mínimo 1200 × 630 px. Salve para conferir o recorte."
        >
          {(control) => (
            <input
              {...control}
              className={`${control.className} min-w-0 w-full`}
              key={`${language}:${draft.snapshot.revision}`}
              type="file"
              accept={PROFILE_ACCEPTED_IMAGES}
              disabled={hasOtherUpload}
              onChange={(event) => {
                const file = event.target.files?.[0];
                draft.selectImage(file ? { language, file } : null);
              }}
            />
          )}
        </EditorialField>
        {hasOtherUpload && (
          <p className="text-sm">
            Salve a imagem escolhida no outro idioma primeiro.
          </p>
        )}
        {pendingForThisLanguage && (
          <p role="status" className="text-sm">
            Alteração de imagem ainda não salva.
          </p>
        )}
        {hasImage && (
          <>
            <Button
              type="button"
              variant="outline"
              disabled={hasOtherUpload}
              onClick={() => draft.selectImage({ language, file: null })}
            >
              Usar imagem padrão
            </Button>
            <EditorialField
              label="Texto alternativo da imagem"
              hint={`Até ${seoLimits.alt} caracteres.`}
            >
              {(control) => (
                <input
                  {...control}
                  value={copy.alt}
                  maxLength={seoLimits.alt}
                  onChange={(event) =>
                    draft.edit(language, "alt", event.target.value)
                  }
                />
              )}
            </EditorialField>
          </>
        )}
      </CardContent>
    </Card>
  );
}

export function SeoEditor({
  initial,
  activeBase,
}: {
  initial: SeoSnapshot;
  activeBase: string;
}) {
  const draft = useSeoDraft(initial);
  const [language, setLanguage] = useState<Language>("pt-BR");
  const [confirmed, setConfirmed] = useState(false);
  const stale = draft.snapshot.baseSha !== activeBase;
  const canSave = stale ? confirmed : draft.dirty;
  const revision = draft.snapshot.revision;
  const busy = draft.status === "saving";
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (canSave) void draft.save(stale ? activeBase : undefined);
      }}
    >
      <fieldset disabled={busy} className="min-w-0 space-y-4">
        <EditorialLanguage
          language={language}
          complete={{
            en: seoComplete(draft.content.en),
            "pt-BR": seoComplete(draft.content["pt-BR"]),
          }}
          onChange={setLanguage}
        />
        <SeoFields draft={draft} language={language} />
        {stale && (
          <label className="flex min-h-11 items-start gap-2 text-sm">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(event) => setConfirmed(event.target.checked)}
            />
            Conferi a versão atual e quero manter o rascunho na nova base.
          </label>
        )}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={!canSave}>
            {busy ? "Salvando…" : "Salvar rascunho"}
          </Button>
          {revision && !draft.dirty && !stale && (
            <Button asChild variant="outline">
              <Link
                prefetch={false}
                href={`${ADMIN_SEO_PATH}/previa?revision=${revision}&lang=${language}`}
              >
                Prévia de SEO
              </Link>
            </Button>
          )}
        </div>
      </fieldset>
      {draft.error && (
        <p role="alert" className="mt-2 text-sm">
          {draft.error}
        </p>
      )}
      <p role="status" className="mt-2 text-sm">
        {draft.status === "saved"
          ? "Rascunho privado salvo. O site não mudou."
          : null}
      </p>
    </form>
  );
}
