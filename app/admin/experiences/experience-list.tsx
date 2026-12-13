import { useState, type MouseEventHandler } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  BriefcaseBusiness,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  formatExperiencePeriod,
  isExperienceMonth,
} from "@/lib/experience-period";
import { cn } from "@/lib/utils";

import { EditorialStatusBadge } from "../editorial/editorial-status-badge";
import {
  type Direction,
  type ExperienceEntry,
  experienceStatus,
  translationComplete,
} from "./experience-edits";

type SortButtonProps = {
  direction: Direction;
  company: string;
  blocked: boolean;
  onClick: MouseEventHandler<HTMLButtonElement>;
};

function SortButton({ direction, company, blocked, onClick }: SortButtonProps) {
  const label = direction === -1 ? "Mover para cima" : "Mover para baixo";
  const Icon = direction === -1 ? ArrowUp : ArrowDown;
  return (
    <Button
      type="button"
      variant="outline"
      aria-disabled={blocked}
      aria-label={`${label}: ${company}`}
      className="h-auto min-h-11 gap-1.5 whitespace-normal wrap-anywhere py-2 aria-disabled:opacity-60"
      onClick={blocked ? undefined : onClick}
    >
      <Icon aria-hidden="true" />
      {label}
    </Button>
  );
}

function draftPeriod({ start, end }: ExperienceEntry["period"]) {
  if (!isExperienceMonth(start) || (end !== null && !isExperienceMonth(end))) {
    return "Período a definir";
  }
  return formatExperiencePeriod({ start, end }, "pt-BR");
}

function EntryDescription({
  entry,
  company,
}: {
  entry: ExperienceEntry;
  company: string;
}) {
  const title =
    entry.translations["pt-BR"].title.trim() ||
    entry.translations.en.title.trim() ||
    "Experiência sem cargo";
  const period = draftPeriod(entry.period);
  const missingTranslation =
    !translationComplete(entry, "pt-BR") || !translationComplete(entry, "en");

  return (
    <div className="space-y-1 wrap-anywhere">
      <h3 className="text-base font-semibold">{title}</h3>
      <p className="text-sm text-muted-foreground">{company}</p>
      <p className="text-xs text-muted-foreground">{period}</p>
      {entry.hidden ? (
        <p className="text-sm font-medium">Oculta no rascunho</p>
      ) : null}
      {missingTranslation ? (
        <p className="text-xs font-medium">
          Tradução pendente. Ainda não está pronta para publicar.
        </p>
      ) : null}
    </div>
  );
}

type EntryCardProps = {
  entry: ExperienceEntry;
  selected: boolean;
  status: "draft" | "published";
  ordering: boolean;
  first: boolean;
  last: boolean;
  pending: boolean;
  onSelect: (id: string, trigger: HTMLButtonElement) => void;
  onMove: (id: string, direction: Direction) => void;
};

function EntryCard({
  entry,
  selected,
  status,
  ordering,
  first,
  last,
  pending,
  onSelect,
  onMove,
}: EntryCardProps) {
  const company = entry.company.trim() || "Empresa a definir";

  function move(direction: Direction): MouseEventHandler<HTMLButtonElement> {
    return (event) => {
      const button = event.currentTarget;
      onMove(entry.id, direction);
      requestAnimationFrame(() => button.focus());
    };
  }

  return (
    <li className="min-w-0">
      <Card className={cn("min-w-0 rounded-xl", selected && "border-primary")}>
        <CardContent className="space-y-2 p-[12px] sm:p-4">
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
            <span className="inline-flex size-9 items-center justify-center rounded-lg bg-secondary text-primary">
              <BriefcaseBusiness className="size-4" aria-hidden="true" />
            </span>
            <EditorialStatusBadge status={status} />
          </div>
          <EntryDescription entry={entry} company={company} />
          {ordering ? (
            <div className="flex min-w-0 flex-wrap gap-2">
              <SortButton
                direction={-1}
                company={company}
                blocked={first || pending}
                onClick={move(-1)}
              />
              <SortButton
                direction={1}
                company={company}
                blocked={last || pending}
                onClick={move(1)}
              />
            </div>
          ) : (
            <Button
              type="button"
              variant="ghost"
              disabled={pending}
              aria-current={selected || undefined}
              aria-label={`Editar ${company}`}
              onClick={(event) => onSelect(entry.id, event.currentTarget)}
            >
              Editar
            </Button>
          )}
        </CardContent>
      </Card>
    </li>
  );
}

type ExperienceListProps = {
  entries: ExperienceEntry[];
  published: ExperienceEntry[];
  selectedId: string;
  pending: boolean;
  onSelect: EntryCardProps["onSelect"];
  onMove: EntryCardProps["onMove"];
};

export function ExperienceList({
  entries,
  published,
  selectedId,
  pending,
  onSelect,
  onMove,
}: ExperienceListProps) {
  const [ordering, setOrdering] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const canOrder = entries.length > 1;

  function move(id: string, direction: Direction) {
    const position =
      entries.findIndex((entry) => entry.id === id) + direction + 1;
    onMove(id, direction);
    setAnnouncement(
      `Experiência movida para a posição ${position} de ${entries.length}.`
    );
  }

  function toggleOrdering() {
    setAnnouncement("");
    setOrdering((previous) => !previous);
  }

  return (
    <section
      aria-labelledby="experience-list-title"
      className="min-w-0 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="experience-list-title"
          tabIndex={-1}
          className="text-sm font-semibold"
        >
          {entries.length === 1
            ? "1 experiência"
            : `${entries.length} experiências`}
        </h2>
        {canOrder ? (
          <Button
            type="button"
            variant="outline"
            aria-pressed={ordering}
            disabled={pending}
            className="h-auto min-h-11 whitespace-normal wrap-anywhere py-2"
            onClick={toggleOrdering}
          >
            <ArrowUpDown aria-hidden="true" />
            Ordenar
          </Button>
        ) : null}
      </div>
      {ordering && announcement ? (
        <p role="status" className="text-sm text-muted-foreground">
          {announcement}
        </p>
      ) : null}
      {entries.length ? (
        <ul className="min-w-0 space-y-3">
          {entries.map((entry, index) => (
            <EntryCard
              key={entry.id}
              entry={entry}
              selected={entry.id === selectedId}
              status={experienceStatus(entry, index, published)}
              ordering={ordering && canOrder}
              first={index === 0}
              last={index === entries.length - 1}
              pending={pending}
              onSelect={onSelect}
              onMove={move}
            />
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">
          Nenhuma experiência no rascunho. Use Nova experiência para começar.
        </p>
      )}
    </section>
  );
}
