"use client";

import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ADMIN_COPY_PATH } from "@/lib/admin/config";
import type { CopySnapshot } from "@/lib/admin/copy/contract";
import type { Language } from "@/types";

import { EditorialField } from "../editorial/editorial-field";
import { EditorialLanguage } from "../editorial/editorial-language";

import {
  ContactFields,
  CopyFields,
  copyGroups,
  PrinciplesOrder,
  type CopyGroup,
} from "./copy-fields";
import { useCopyDraft } from "./use-copy-draft";

export function CopyEditor({
  initial,
  activeBase,
}: {
  initial: CopySnapshot;
  activeBase: string;
}) {
  const draft = useCopyDraft(initial, activeBase);
  const [language, setLanguage] = useState<Language>("pt-BR");
  const [group, setGroup] = useState<CopyGroup>("principles");
  const [checkedBase, setCheckedBase] = useState(false);
  const busy = draft.status === "saving";
  const canSave = draft.stale ? checkedBase : draft.dirty;
  const revision =
    !draft.dirty && !draft.stale ? draft.snapshot.revision : null;
  const { copy, edit } = draft;

  return (
    <form
      className="min-w-0 space-y-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (canSave) void draft.save();
      }}
    >
      <fieldset disabled={busy} className="min-w-0 space-y-4">
        <legend className="sr-only">Editar textos institucionais</legend>
        <EditorialField label="Seção dos textos">
          {(control) => (
            <select
              {...control}
              value={group}
              onChange={(event) =>
                setGroup(event.currentTarget.value as CopyGroup)
              }
            >
              {Object.entries(copyGroups).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          )}
        </EditorialField>
        <EditorialLanguage
          language={language}
          complete={{
            "pt-BR": Object.values(copy.strings["pt-BR"]).every((text) =>
              text.trim()
            ),
            en: Object.values(copy.strings.en).every((text) => text.trim()),
          }}
          onChange={setLanguage}
        />
        <Card className="min-w-0 rounded-xl">
          <CardContent className="space-y-4 p-3 sm:p-6">
            <CopyFields
              group={group}
              language={language}
              copy={copy}
              onChange={edit}
            />
            {group === "contact" ? (
              <ContactFields copy={copy} onChange={edit} />
            ) : null}
            {group === "principles" ? (
              <PrinciplesOrder
                language={language}
                copy={copy}
                onChange={edit}
              />
            ) : null}
          </CardContent>
        </Card>
        {draft.stale ? (
          <label className="flex min-h-11 items-start gap-2 text-sm">
            <input
              type="checkbox"
              className="mt-1 accent-primary"
              checked={checkedBase}
              onChange={(event) => setCheckedBase(event.target.checked)}
            />
            A versão publicada mudou. Conferi o site e quero manter estes textos
            na nova base.
          </label>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Button
            type="submit"
            className="h-auto min-h-11 max-w-full whitespace-normal wrap-anywhere"
            disabled={!canSave}
          >
            {busy ? "Salvando…" : "Salvar rascunho"}
          </Button>
          {revision ? (
            <Button
              asChild
              variant="outline"
              className="h-auto min-h-11 max-w-full whitespace-normal wrap-anywhere"
            >
              <Link
                prefetch={false}
                href={`${ADMIN_COPY_PATH}/previa?revision=${revision}`}
              >
                Prévia dos textos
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
      <p role="status" className="text-sm">
        {draft.status === "saved"
          ? "Rascunho privado salvo. O site não mudou."
          : null}
      </p>
    </form>
  );
}
