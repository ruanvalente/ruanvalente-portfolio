import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  TECHNOLOGY_ICONS,
  technologyName,
  type Technology,
} from "@/lib/technology-catalog";

import { EditorialField } from "../editorial/editorial-field";
import { catalogId, moveItem } from "./catalog-edits";
import { OrderButtons } from "./technology-list";

function TechnologyDetails({
  item,
  onChange,
}: {
  item: Technology;
  onChange: (next: Technology) => void;
}) {
  return (
    <div className="min-w-0 space-y-3">
      <EditorialField label="Nome da tecnologia" hint={`ID fixo: ${item.id}`}>
        {(field) => (
          <input
            {...field}
            maxLength={80}
            value={item.name}
            onChange={(event) =>
              onChange({ ...item, name: event.target.value })
            }
          />
        )}
      </EditorialField>
      {item.ptBr !== undefined ? (
        <EditorialField label="Rótulo de competência (PT-BR)">
          {(field) => (
            <input
              {...field}
              maxLength={80}
              value={item.ptBr}
              onChange={(event) =>
                onChange({ ...item, ptBr: event.target.value })
              }
            />
          )}
        </EditorialField>
      ) : null}
      <EditorialField label="Ícone da faixa">
        {(field) => (
          <select
            {...field}
            value={item.icon ?? ""}
            onChange={(event) => {
              const icon = TECHNOLOGY_ICONS.find(
                (value) => value === event.target.value
              );
              onChange({ ...item, icon: icon ?? null });
            }}
          >
            <option value="">Sem ícone</option>
            {TECHNOLOGY_ICONS.map((icon) => (
              <option key={icon}>{icon}</option>
            ))}
          </select>
        )}
      </EditorialField>
      <label className="flex min-h-11 items-start gap-2 text-sm">
        <input
          type="checkbox"
          className="mt-1 accent-primary"
          checked={item.archived}
          onChange={(event) =>
            onChange({ ...item, archived: event.target.checked })
          }
        />
        Arquivar sem remover dos usos existentes
      </label>
    </div>
  );
}

export function TechnologyFields({
  items,
  onChange,
}: {
  items: Technology[];
  onChange: (items: Technology[]) => void;
}) {
  const [selected, setSelected] = useState("");
  const [name, setName] = useState("");
  const item = items.find(({ id }) => id === selected) ?? items[0];

  function add() {
    const trimmed = name.trim();
    if (!trimmed || items.length >= 200) return;
    const id = catalogId(
      trimmed,
      items.flatMap(({ id, alias }) => (alias ? [id, alias] : [id]))
    );
    onChange([...items, { id, name: trimmed, icon: null, archived: false }]);
    setSelected(id);
    setName("");
  }

  return (
    <div className="space-y-5">
      <div className="space-y-2 rounded-md border border-border p-3">
        <EditorialField label="Nova tecnologia">
          {(field) => (
            <input
              {...field}
              value={name}
              maxLength={80}
              onChange={(event) => setName(event.target.value)}
            />
          )}
        </EditorialField>
        <Button
          type="button"
          variant="outline"
          disabled={!name.trim() || items.length >= 200}
          onClick={add}
        >
          Criar tecnologia
        </Button>
      </div>
      {item ? (
        <div className="space-y-3">
          <EditorialField label="Tecnologia para editar">
            {(field) => (
              <select
                {...field}
                value={item.id}
                onChange={(event) => setSelected(event.target.value)}
              >
                {items.map((option) => (
                  <option key={option.id} value={option.id}>
                    {technologyName(option, "pt-BR")}
                    {option.archived ? " (arquivada)" : ""}
                  </option>
                ))}
              </select>
            )}
          </EditorialField>
          <TechnologyDetails
            item={item}
            onChange={(next) =>
              onChange(
                items.map((value) => (value.id === next.id ? next : value))
              )
            }
          />
          <OrderButtons
            label={item.name}
            index={items.indexOf(item)}
            length={items.length}
            onMove={(direction) =>
              onChange(moveItem(items, items.indexOf(item), direction))
            }
          />
        </div>
      ) : null}
    </div>
  );
}
