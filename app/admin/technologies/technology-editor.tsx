"use client";

import { useState } from "react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ADMIN_TECHNOLOGIES_PATH } from "@/lib/admin/config";
import type { TechnologySnapshot } from "@/lib/admin/technologies/contract";

import { CategoryFields } from "./category-fields";
import { TechnologyFields } from "./technology-fields";
import { TechnologyList } from "./technology-list";
import { useTechnologyDraft } from "./use-technology-draft";

const sections = [
  { value: "catalog", label: "Catálogo" },
  { value: "categories", label: "Categorias" },
  { value: "featured", label: "Faixa de destaques" },
] as const;

type View = (typeof sections)[number]["value"];

function EditorSection({
  view,
  draft,
}: {
  view: View;
  draft: ReturnType<typeof useTechnologyDraft>;
}) {
  const { catalog, edit } = draft;
  if (view === "categories")
    return (
      <CategoryFields
        categories={catalog.categories}
        items={catalog.items}
        onChange={(categories) => edit({ ...catalog, categories })}
      />
    );
  if (view === "featured")
    return (
      <TechnologyList
        items={catalog.items}
        selected={catalog.featured}
        max={24}
        onChange={(featured) => edit({ ...catalog, featured })}
      />
    );
  return (
    <TechnologyFields
      items={catalog.items}
      onChange={(items) => edit({ ...catalog, items })}
    />
  );
}

export function TechnologyEditor({
  initial,
  activeBase,
}: {
  initial: TechnologySnapshot;
  activeBase: string;
}) {
  const draft = useTechnologyDraft(initial, activeBase);
  const [view, setView] = useState<View>("catalog");
  const [checkedBase, setCheckedBase] = useState(false);
  const busy = draft.status === "saving";
  const canSave = draft.stale ? checkedBase : draft.dirty;
  const canPreview = draft.snapshot.revision && !draft.dirty && !draft.stale;

  return (
    <form
      className="min-w-0 space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (canSave) void draft.save();
      }}
    >
      <fieldset className="min-w-0 space-y-4" disabled={busy}>
        <legend className="sr-only">Editar catálogo de tecnologias</legend>
        <div
          role="group"
          aria-label="Áreas do catálogo"
          className="flex flex-wrap gap-2"
        >
          {sections.map(({ value, label }) => (
            <Button
              key={value}
              type="button"
              variant={view === value ? "secondary" : "outline"}
              className="h-auto min-h-11 whitespace-normal wrap-anywhere"
              aria-pressed={view === value}
              onClick={() => setView(value)}
            >
              {label}
            </Button>
          ))}
        </div>
        <Card className="min-w-0 rounded-xl">
          <CardContent className="p-3 sm:p-6">
            <EditorSection view={view} draft={draft} />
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
            Conferi a versão publicada e quero manter o rascunho na nova base.
          </label>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Button
            type="submit"
            className="h-auto min-h-11 whitespace-normal"
            disabled={!canSave}
          >
            {busy ? "Salvando…" : "Salvar rascunho"}
          </Button>
          {canPreview ? (
            <Button asChild variant="outline">
              <Link
                prefetch={false}
                href={`${ADMIN_TECHNOLOGIES_PATH}/previa?revision=${draft.snapshot.revision}`}
              >
                Prévia do catálogo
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
