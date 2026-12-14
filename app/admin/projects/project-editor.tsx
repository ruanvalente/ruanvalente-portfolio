"use client";

import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ADMIN_PROJECTS_PATH } from "@/lib/admin/config";
import type { ProjectSnapshot } from "@/lib/admin/projects/contract";
import { projectLimits, type Project } from "@/lib/project-catalog";
import type { Technology } from "@/lib/technology-catalog";

import { EditorialField } from "../editorial/editorial-field";
import { moveItem } from "../technologies/catalog-edits";
import { OrderButtons } from "../technologies/technology-list";
import { ProjectFields } from "./project-fields";
import { useProjectDraft } from "./use-project-draft";

function newProject(): Project {
  return {
    id: `project-${crypto.randomUUID()}`,
    domain: "frontend",
    hidden: false,
    translations: {
      en: { title: "", description: "" },
      "pt-BR": { title: "", description: "" },
    },
    technologies: [],
    links: [],
    mock: null,
  };
}

function labelFor(project: Project) {
  return (
    project.translations["pt-BR"].title.trim() ||
    project.translations.en.title.trim() ||
    "Novo projeto"
  );
}

function Options({ projects }: { projects: Project[] }) {
  return projects.map((project) => (
    <option key={project.id} value={project.id}>
      {labelFor(project)}
      {project.hidden ? " (oculto)" : ""}
    </option>
  ));
}

function Ordering({
  list,
  position,
  length,
  label,
  onMove,
}: {
  list: string;
  position: number;
  length: number;
  label: string;
  onMove: (direction: -1 | 1) => void;
}) {
  return (
    <div className="space-y-2">
      <p className="text-sm" role="status">
        Posição {list}: {position + 1} de {length}
      </p>
      <OrderButtons
        label={label}
        index={position}
        length={length}
        onMove={onMove}
      />
    </div>
  );
}

export function ProjectEditor({
  initial,
  activeBase,
  technologies,
}: {
  initial: ProjectSnapshot;
  activeBase: string;
  technologies: Technology[];
}) {
  const draft = useProjectDraft(initial, activeBase);
  const { projects, featured } = draft.catalog;
  const [selected, setSelected] = useState(
    initial.catalog.projects[0]?.id ?? ""
  );
  const [checkedBase, setCheckedBase] = useState(false);
  const index = projects.findIndex(({ id }) => id === selected);
  const project = projects[index];
  const featuredIndex = featured.indexOf(selected);
  const pinned = featuredIndex >= 0;
  const featuredSet = new Set(featured);
  const regular = projects.filter(({ id }) => !featuredSet.has(id));
  const regularIndex = regular.findIndex(({ id }) => id === selected);
  const busy = draft.status === "saving";
  const canSave = draft.stale ? checkedBase : draft.dirty;
  const revision =
    !draft.dirty && !draft.stale ? draft.snapshot.revision : null;

  function add() {
    const next = newProject();
    draft.edit({ ...draft.catalog, projects: [...projects, next] });
    setSelected(next.id);
  }

  function edit(next: Project) {
    draft.edit({
      ...draft.catalog,
      projects: projects.map((item) => (item.id === next.id ? next : item)),
    });
  }

  function pin(enabled: boolean) {
    const next = enabled
      ? [...featured, selected]
      : featured.filter((id) => id !== selected);
    draft.edit({ ...draft.catalog, featured: next });
  }

  function reorder(direction: -1 | 1) {
    if (pinned) {
      draft.edit({
        ...draft.catalog,
        featured: moveItem(featured, featuredIndex, direction),
      });
      return;
    }
    const reordered = moveItem(regular, regularIndex, direction);
    let cursor = 0;
    draft.edit({
      ...draft.catalog,
      projects: projects.map((item) =>
        featuredSet.has(item.id) ? item : reordered[cursor++]
      ),
    });
  }

  return (
    <form
      className="min-w-0 space-y-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (canSave) void draft.save();
      }}
    >
      <fieldset className="min-w-0 space-y-4" disabled={busy}>
        <legend className="sr-only">Editar catálogo de projetos</legend>
        <div className="grid min-w-0 items-end gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
          {projects.length ? (
            <div className="min-w-0">
              <EditorialField label="Projeto selecionado">
                {(control) => (
                  <select
                    {...control}
                    value={selected}
                    onChange={(event) => setSelected(event.target.value)}
                  >
                    <Options projects={projects} />
                  </select>
                )}
              </EditorialField>
            </div>
          ) : null}
          <Button
            type="button"
            variant="outline"
            className="h-auto min-h-11 max-w-full justify-self-start whitespace-normal wrap-anywhere"
            onClick={add}
            disabled={projects.length >= projectLimits.projects}
          >
            Novo projeto
          </Button>
        </div>
        {project ? (
          <Card className="min-w-0 rounded-xl">
            <CardContent className="space-y-4 p-3 sm:p-6">
              <Ordering
                list={pinned ? "nos destaques" : "no catálogo"}
                position={pinned ? featuredIndex : regularIndex}
                length={pinned ? featured.length : regular.length}
                label={labelFor(project)}
                onMove={reorder}
              />
              <ProjectFields
                key={project.id}
                project={project}
                catalog={technologies}
                featured={pinned}
                canPin={featured.length < projectLimits.featured}
                onChange={edit}
                pin={pin}
              />
            </CardContent>
          </Card>
        ) : null}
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
                href={`${ADMIN_PROJECTS_PATH}/previa?revision=${revision}`}
              >
                Prévia dos projetos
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
