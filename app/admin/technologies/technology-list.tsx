import { Button } from "@/components/ui/button";
import {
  availableTechnologies,
  catalogIndex,
  technologyName,
  type Technology,
} from "@/lib/technology-catalog";

import { EditorialField } from "../editorial/editorial-field";
import { moveItem } from "./catalog-edits";

const itemButton = "h-auto min-h-11 whitespace-normal wrap-anywhere py-2";

export function OrderButtons({
  label,
  index,
  length,
  onMove,
}: {
  label: string;
  index: number;
  length: number;
  onMove: (direction: -1 | 1) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        type="button"
        variant="outline"
        className={itemButton}
        aria-label={`Subir ${label}`}
        disabled={index === 0}
        onClick={() => onMove(-1)}
      >
        Subir
      </Button>
      <Button
        type="button"
        variant="outline"
        className={itemButton}
        aria-label={`Descer ${label}`}
        disabled={index === length - 1}
        onClick={() => onMove(1)}
      >
        Descer
      </Button>
    </div>
  );
}

export function TechnologyList({
  items,
  selected,
  onChange,
  label = "Adicionar tecnologia",
  max = 40,
}: {
  items: Technology[];
  selected: string[];
  onChange: (refs: string[]) => void;
  label?: string;
  max?: number;
}) {
  const index = catalogIndex(items);
  const available = availableTechnologies(items, selected);
  const seen = new Map<string, number>();
  return (
    <div className="min-w-0 space-y-3">
      <EditorialField
        label={label}
        hint="Só tecnologias ativas entram em novas seleções."
      >
        {(control) => (
          <select
            {...control}
            value=""
            disabled={selected.length >= max || !available.length}
            onChange={(event) => {
              if (event.target.value)
                onChange([...selected, event.target.value]);
            }}
          >
            <option value="">Selecione uma opção</option>
            {available.map((item) => (
              <option key={item.id} value={item.id}>
                {technologyName(item, "pt-BR")}
              </option>
            ))}
          </select>
        )}
      </EditorialField>
      {selected.length ? (
        <ol className="space-y-2">
          {selected.map((ref, position) => {
            const item = index.get(ref);
            const occurrence = (seen.get(ref) ?? 0) + 1;
            seen.set(ref, occurrence);
            const name = item ? technologyName(item, "pt-BR") : ref;
            return (
              <li
                key={`${ref}-${occurrence}`}
                className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-2 text-sm"
              >
                <span className="min-w-0 wrap-anywhere">
                  {name}
                  {item?.archived ? " (arquivada)" : ""}
                </span>
                <div className="flex flex-wrap gap-2">
                  <OrderButtons
                    label={name}
                    index={position}
                    length={selected.length}
                    onMove={(direction) =>
                      onChange(moveItem(selected, position, direction))
                    }
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    className={itemButton}
                    aria-label={`Remover ${name} desta lista`}
                    onClick={() =>
                      onChange(
                        selected.filter((_, cursor) => cursor !== position)
                      )
                    }
                  >
                    Remover
                  </Button>
                </div>
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="text-sm text-muted-foreground">
          Nenhuma tecnologia selecionada.
        </p>
      )}
    </div>
  );
}
