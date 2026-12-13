import {
  type ProfileCopy,
  type ProfileField,
  profileFieldLimits,
} from "@/lib/profile-content";
import type { Language } from "@/types";

import { EditorialField } from "../editorial/editorial-field";

const profileFields = [
  ["role", "Título profissional"],
  ["subtitle", "Subtítulo"],
  ["introduction", "Apresentação no desktop"],
  ["mobileIntroduction", "Apresentação no mobile"],
  ["portraitAlt", "Texto alternativo da foto"],
] as const satisfies [ProfileField, string][];

const aboutFields = [
  ["aboutTitle", "Título de Sobre"],
  ["aboutEmphasis", "Trecho em destaque do título"],
  ["aboutHeading", "Título de Quem sou"],
  ["aboutFirst", "Primeiro parágrafo"],
  ["aboutSecond", "Segundo parágrafo"],
  ["aboutThird", "Terceiro parágrafo"],
  ["location", "Localização"],
  ["position", "Cargo e empresa"],
  ["education", "Formação"],
] as const satisfies [ProfileField, string][];

type Props = {
  copy: ProfileCopy;
  lang: Language;
  onChange: (field: ProfileField, value: string) => void;
};

function FieldSet({
  title,
  fields,
  copy,
  lang,
  onChange,
}: Props & {
  title: string;
  fields: readonly (readonly [ProfileField, string])[];
}) {
  return (
    <fieldset className="min-w-0 space-y-3">
      <legend className="mb-2 font-semibold">{title}</legend>
      {fields.map(([field, label]) => {
        const limit = profileFieldLimits[field];
        return (
          <EditorialField
            key={field}
            label={label}
            hint={
              field === "portraitAlt"
                ? "Descreva a foto para quem não pode vê-la."
                : undefined
            }
          >
            {(control) =>
              limit >= 500 ? (
                <textarea
                  {...control}
                  lang={lang}
                  rows={3}
                  maxLength={limit}
                  value={copy[field]}
                  onChange={(e) => onChange(field, e.target.value)}
                />
              ) : (
                <input
                  {...control}
                  lang={lang}
                  maxLength={limit}
                  value={copy[field]}
                  onChange={(e) => onChange(field, e.target.value)}
                />
              )
            }
          </EditorialField>
        );
      })}
    </fieldset>
  );
}

export function ProfileFields(props: Props) {
  return (
    <div className="grid min-w-0 gap-6 md:grid-cols-2">
      <FieldSet title="Apresentação" fields={profileFields} {...props} />
      <FieldSet title="Sobre" fields={aboutFields} {...props} />
    </div>
  );
}
