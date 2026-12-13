"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ADMIN_PROFILE_PATH } from "@/lib/admin/config";
import type { ProfileDraft } from "@/lib/admin/profile/drafts";
import { PROFILE_ACCEPTED_IMAGES } from "@/lib/admin/profile/portrait-contract";
import type { Language } from "@/types";

import { EditorialField } from "../editorial/editorial-field";
import { EditorialLanguage } from "../editorial/editorial-language";
import { ProfileFields } from "./profile-fields";
import { useProfileDraft } from "./use-profile-draft";

function allFilled(profile: ProfileDraft["profile"]["translations"][Language]) {
  return Object.values(profile).every((text) => text.trim().length > 0);
}

export function ProfileEditor({
  initial,
  activeBase = initial.baseSha,
}: {
  initial: ProfileDraft;
  activeBase?: string;
}) {
  const [lang, setLanguage] = useState<Language>("pt-BR");
  const [confirmBase, setConfirmBase] = useState(false);
  const draft = useProfileDraft(initial);
  const { revision, profile, portrait } = draft.snapshot;
  const portraitSource = portrait
    ? `data:image/webp;base64,${portrait.base64}`
    : profile.portrait;
  const stale = draft.snapshot.baseSha !== activeBase;
  const canPreview = revision && draft.saved && !stale;
  const canSave = stale ? confirmBase : !draft.saved;
  const busy = draft.status === "saving";

  return (
    <form
      className="space-y-5"
      onSubmit={(event) => {
        event.preventDefault();
        if (canSave) void draft.save(stale ? activeBase : undefined);
      }}
    >
      <fieldset disabled={busy} className="min-w-0 space-y-5">
        <EditorialLanguage
          language={lang}
          complete={{
            "pt-BR": allFilled(draft.translations["pt-BR"]),
            en: allFilled(draft.translations.en),
          }}
          onChange={setLanguage}
        />
        <Card className="rounded-xl">
          <CardContent className="space-y-4 p-4 sm:p-6">
            <h2 className="font-semibold">Foto principal</h2>
            <figure className="relative aspect-[4/4.4] w-36 max-w-full overflow-hidden rounded-full border border-border">
              <Image
                src={portraitSource}
                alt={profile.translations[lang].portraitAlt}
                fill
                className="object-cover object-[center_22%]"
                sizes="144px"
              />
            </figure>
            <EditorialField
              label="Escolher foto"
              hint="JPEG, PNG ou WebP, até 2 MB. Mínimo de 460 × 460 px. Salve para conferir o recorte e a versão sem metadados."
            >
              {(control) => (
                <input
                  {...control}
                  key={revision ?? "published"}
                  type="file"
                  accept={PROFILE_ACCEPTED_IMAGES}
                  onChange={(event) =>
                    draft.selectPhoto(event.target.files?.[0] ?? null)
                  }
                />
              )}
            </EditorialField>
          </CardContent>
        </Card>
        <Card className="rounded-xl">
          <CardContent className="p-4 sm:p-6">
            <ProfileFields
              lang={lang}
              copy={draft.translations[lang]}
              onChange={(field, value) => draft.edit(lang, field, value)}
            />
          </CardContent>
        </Card>
        {stale ? (
          <div className="space-y-2 rounded-lg border border-border bg-card p-3 text-sm">
            <p>
              O site mudou desde esta revisão. Seu rascunho continua intacto.
            </p>
            <label className="flex min-h-11 items-start gap-2">
              <input
                className="mt-1 accent-primary"
                type="checkbox"
                checked={confirmBase}
                onChange={(event) => setConfirmBase(event.target.checked)}
              />
              Conferi a versão atual e quero manter este rascunho na nova base.
            </label>
          </div>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={!canSave}>
            {busy ? "Salvando…" : "Salvar rascunho"}
          </Button>
          {canPreview ? (
            <Button asChild variant="outline">
              <Link
                target="_blank"
                rel="noopener"
                prefetch={false}
                href={`${ADMIN_PROFILE_PATH}/previa?revision=${revision}&lang=${lang}`}
              >
                Prévia (nova aba)
              </Link>
            </Button>
          ) : null}
        </div>
      </fieldset>
      {draft.error ? (
        <p role="alert" className="text-sm wrap-anywhere">
          {draft.error}
        </p>
      ) : null}
      <p className="text-sm" role="status">
        {draft.status === "saved"
          ? "Rascunho privado salvo. O site não mudou."
          : null}
      </p>
    </form>
  );
}
