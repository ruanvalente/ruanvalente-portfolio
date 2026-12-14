import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { Language } from "@/types";
import type { Technology, TechnologyGroup } from "@/lib/technology-catalog";

import { EditorialField } from "../editorial/editorial-field";
import { catalogId, moveItem } from "./catalog-edits";
import { OrderButtons, TechnologyList } from "./technology-list";

const languages = ["pt-BR", "en"] as const;

function CategoryCopy({
  category,
  lang,
  onChange,
}: {
  category: TechnologyGroup;
  lang: Language;
  onChange: (value: TechnologyGroup) => void;
}) {
  const label = lang === "en" ? "EN" : "PT-BR";
  return (
    <fieldset className="min-w-0 space-y-3 rounded-md border border-border p-3">
      <legend className="px-1 text-sm font-medium">{label}</legend>
      <EditorialField label={`Nome da categoria (${label})`}>
        {(field) => (
          <input
            {...field}
            lang={lang}
            maxLength={80}
            value={category.name[lang]}
            onChange={(event) =>
              onChange({
                ...category,
                name: { ...category.name, [lang]: event.target.value },
              })
            }
          />
        )}
      </EditorialField>
      <EditorialField label={`Descrição da categoria (${label})`}>
        {(field) => (
          <textarea
            {...field}
            lang={lang}
            rows={2}
            maxLength={320}
            value={category.description[lang]}
            onChange={(event) =>
              onChange({
                ...category,
                description: {
                  ...category.description,
                  [lang]: event.target.value,
                },
              })
            }
          />
        )}
      </EditorialField>
    </fieldset>
  );
}

export function CategoryFields({
  categories,
  items,
  onChange,
}: {
  categories: TechnologyGroup[];
  items: Technology[];
  onChange: (groups: TechnologyGroup[]) => void;
}) {
  const [selected, setSelected] = useState("");
  const category =
    categories.find(({ id }) => id === selected) ?? categories[0];

  function add() {
    const id = catalogId(
      "nova-categoria",
      categories.map(({ id }) => id)
    );
    onChange([
      ...categories,
      {
        id,
        name: { "pt-BR": "", en: "" },
        description: { "pt-BR": "", en: "" },
        items: [],
      },
    ]);
    setSelected(id);
  }

  function change(next: TechnologyGroup) {
    onChange(categories.map((item) => (item.id === next.id ? next : item)));
  }

  return (
    <div className="space-y-4">
      <Button
        type="button"
        variant="outline"
        disabled={categories.length >= 32}
        onClick={add}
      >
        Nova categoria
      </Button>
      {category ? (
        <>
          <EditorialField label="Categoria para editar">
            {(field) => (
              <select
                {...field}
                value={category.id}
                onChange={(event) => setSelected(event.target.value)}
              >
                {categories.map(({ id, name }) => (
                  <option key={id} value={id}>
                    {name["pt-BR"] || "Categoria sem nome"}
                  </option>
                ))}
              </select>
            )}
          </EditorialField>
          <OrderButtons
            label={category.name["pt-BR"] || "categoria"}
            index={categories.indexOf(category)}
            length={categories.length}
            onMove={(direction) =>
              onChange(
                moveItem(categories, categories.indexOf(category), direction)
              )
            }
          />
          {languages.map((lang) => (
            <CategoryCopy
              key={lang}
              lang={lang}
              category={category}
              onChange={change}
            />
          ))}
          <TechnologyList
            items={items}
            selected={category.items}
            onChange={(refs) => change({ ...category, items: refs })}
          />
        </>
      ) : null}
    </div>
  );
}
