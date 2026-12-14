"use client";

import {
  contactKeys,
  contactLabels,
  copyFields,
  copyLabels,
  copyTextLimit,
  principleKey,
  type CopyKey,
  type PortfolioCopy,
} from "@/lib/copy-content";
import type { Language } from "@/types";

import { EditorialField } from "../editorial/editorial-field";
import { moveItem } from "../technologies/catalog-edits";
import { OrderButtons } from "../technologies/technology-list";

export type CopyGroup = keyof typeof copyFields;
export const copyGroups: Record<CopyGroup, string> = {
  principles: "Princípios",
  cta: "Chamadas para ação",
  contact: "Contato",
  footer: "Rodapé",
  navigation: "Navegação",
};

export function CopyFields({
  group,
  language,
  copy,
  onChange,
}: {
  group: CopyGroup;
  language: Language;
  copy: PortfolioCopy;
  onChange: (next: PortfolioCopy) => void;
}) {
  const keys = Object.keys(copyFields[group]) as CopyKey[];
  function editText(key: CopyKey, value: string) {
    onChange({
      ...copy,
      strings: {
        ...copy.strings,
        [language]: { ...copy.strings[language], [key]: value },
      },
    });
  }
  return (
    <div className="grid min-w-0 gap-3 sm:grid-cols-2">
      {keys.map((key) => {
        const limit = copyTextLimit(key);
        const value = copy.strings[language][key];
        return (
          <EditorialField
            key={key}
            label={`${copyLabels[key]} (${language === "en" ? "EN" : "PT-BR"})`}
          >
            {(control) =>
              limit > 120 ? (
                <textarea
                  {...control}
                  rows={3}
                  maxLength={limit}
                  value={value}
                  onChange={(event) => editText(key, event.target.value)}
                />
              ) : (
                <input
                  {...control}
                  maxLength={limit}
                  value={value}
                  onChange={(event) => editText(key, event.target.value)}
                />
              )
            }
          </EditorialField>
        );
      })}
    </div>
  );
}

export function ContactFields({
  copy,
  onChange,
}: {
  copy: PortfolioCopy;
  onChange: (next: PortfolioCopy) => void;
}) {
  return (
    <section className="space-y-3">
      <h2 className="font-semibold">Destinos públicos</h2>
      <p className="text-sm text-muted-foreground">
        Os destinos são compartilhados pelos dois idiomas.
      </p>
      <div className="grid min-w-0 gap-3 sm:grid-cols-2">
        {contactKeys.map((key) => (
          <EditorialField key={key} label={contactLabels[key]}>
            {(control) => (
              <input
                {...control}
                type={key === "email" ? "email" : "url"}
                maxLength={254}
                value={copy.contact[key]}
                onChange={(event) =>
                  onChange({
                    ...copy,
                    contact: { ...copy.contact, [key]: event.target.value },
                  })
                }
              />
            )}
          </EditorialField>
        ))}
      </div>
    </section>
  );
}

export function PrinciplesOrder({
  language,
  copy,
  onChange,
}: {
  language: Language;
  copy: PortfolioCopy;
  onChange: (next: PortfolioCopy) => void;
}) {
  const { principles } = copy;
  return (
    <section className="space-y-3">
      <h2 className="font-semibold">Ordem dos princípios</h2>
      <ol className="space-y-2" aria-label="Ordem dos princípios">
        {principles.map((id, index) => (
          <li
            key={id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-2 text-sm"
          >
            <span className="min-w-0 wrap-anywhere">
              {copy.strings[language][principleKey(id)]}
            </span>
            <OrderButtons
              label={`princípio ${id}`}
              index={index}
              length={principles.length}
              onMove={(direction) =>
                onChange({
                  ...copy,
                  principles: moveItem(principles, index, direction),
                })
              }
            />
          </li>
        ))}
      </ol>
    </section>
  );
}
