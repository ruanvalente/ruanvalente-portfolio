import { useState } from "react";

import { Button } from "@/components/ui/button";
import { createTranslator } from "@/lib/i18n";
import {
  completeProject,
  isProjectLink,
  projectDomains,
  projectLimits,
  showcaseMocks,
  type Project,
  type ProjectLink,
} from "@/lib/project-catalog";
import type { Technology } from "@/lib/technology-catalog";
import type { Language } from "@/types";

import { EditorialField } from "../editorial/editorial-field";
import { EditorialLanguage } from "../editorial/editorial-language";
import { TechnologyList } from "../technologies/technology-list";

const t = createTranslator("pt-BR");
const fieldButton =
  "h-auto min-h-11 max-w-full whitespace-normal wrap-anywhere";
const models = {
  "meu-ritmo": "Meu Ritmo",
  veropreco: "Ver-o-Preço",
  ninho: "Ninho",
  diabem: "DiaBem Web",
  "diabem-app": "DiaBem App",
  "image-compressor": "Image Compressor",
} as const;

function LinkFields({
  links,
  onChange,
}: {
  links: ProjectLink[];
  onChange: (links: ProjectLink[]) => void;
}) {
  function update(index: number, value: ProjectLink) {
    onChange(links.map((link, cursor) => (cursor === index ? value : link)));
  }

  return (
    <fieldset className="min-w-0 space-y-3">
      <legend className="text-sm font-semibold">Links do projeto</legend>
      {links.map((link, index) => (
        <div
          key={index}
          className="grid min-w-0 gap-3 rounded-md border border-border p-2 sm:grid-cols-[8rem_minmax(0,1fr)_auto]"
        >
          <EditorialField label={`Tipo do link ${index + 1}`}>
            {(control) => (
              <select
                {...control}
                value={link.kind}
                onChange={(event) =>
                  update(index, {
                    ...link,
                    kind: event.target.value === "demo" ? "demo" : "repository",
                  })
                }
              >
                <option value="repository">Repositório</option>
                <option value="demo">Demonstração</option>
              </select>
            )}
          </EditorialField>
          <EditorialField
            label={`URL do link ${index + 1}`}
            hint="HTTPS; repositórios devem ficar no GitHub."
            error={
              link.href && !isProjectLink(link.href.trim(), link.kind)
                ? "Informe um link permitido."
                : undefined
            }
          >
            {(control) => (
              <input
                {...control}
                type="url"
                value={link.href}
                maxLength={500}
                onChange={(event) =>
                  update(index, { ...link, href: event.target.value })
                }
              />
            )}
          </EditorialField>
          <Button
            type="button"
            variant="outline"
            className={fieldButton}
            onClick={() =>
              onChange(links.filter((_, cursor) => cursor !== index))
            }
          >
            Remover link {index + 1}
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        className={fieldButton}
        disabled={links.length >= projectLimits.links}
        onClick={() => onChange([...links, { kind: "repository", href: "" }])}
      >
        Adicionar link
      </Button>
    </fieldset>
  );
}

type FieldsProps = {
  project: Project;
  catalog: Technology[];
  featured: boolean;
  pin: (enabled: boolean) => void;
  canPin: boolean;
  onChange: (value: Project) => void;
};

export function ProjectFields({
  project,
  catalog,
  featured,
  pin,
  canPin,
  onChange,
}: FieldsProps) {
  const [language, selectLanguage] = useState<Language>("pt-BR");
  const value = project.translations[language];
  function text(field: keyof typeof value, next: string) {
    onChange({
      ...project,
      translations: {
        ...project.translations,
        [language]: { ...value, [field]: next },
      },
    });
  }

  return (
    <section
      aria-labelledby="project-editor-title"
      className="min-w-0 space-y-4"
    >
      <h2 id="project-editor-title" className="text-lg font-semibold">
        Editar projeto
      </h2>
      <EditorialLanguage
        language={language}
        onChange={selectLanguage}
        complete={{
          "pt-BR": completeProject(project, "pt-BR"),
          en: completeProject(project, "en"),
        }}
      />
      <EditorialField label={`Título (${language === "en" ? "EN" : "PT-BR"})`}>
        {(control) => (
          <input
            {...control}
            maxLength={projectLimits.title}
            value={value.title}
            onChange={(event) => text("title", event.target.value)}
          />
        )}
      </EditorialField>
      <EditorialField
        label={`Descrição (${language === "en" ? "EN" : "PT-BR"})`}
      >
        {(control) => (
          <textarea
            {...control}
            rows={3}
            maxLength={projectLimits.description}
            value={value.description}
            onChange={(event) => text("description", event.target.value)}
          />
        )}
      </EditorialField>
      <EditorialField label="Categoria do projeto">
        {(control) => (
          <select
            {...control}
            value={project.domain}
            onChange={(event) => {
              const domain = projectDomains.find(
                (item) => item === event.target.value
              );
              if (domain) onChange({ ...project, domain });
            }}
          >
            {projectDomains.map((domain) => (
              <option value={domain} key={domain}>
                {t(`projects.filter.${domain}`)}
              </option>
            ))}
          </select>
        )}
      </EditorialField>
      <TechnologyList
        label="Tecnologias do projeto"
        items={catalog}
        selected={project.technologies}
        onChange={(technologies) => onChange({ ...project, technologies })}
      />
      <LinkFields
        links={project.links}
        onChange={(links) => onChange({ ...project, links })}
      />
      <EditorialField
        label="Modelo de destaque"
        hint={
          featured
            ? "Desafixe para retirar o modelo."
            : "Use um modelo que represente o projeto."
        }
      >
        {(control) => (
          <select
            {...control}
            value={project.mock ?? ""}
            onChange={(event) => {
              const mock = showcaseMocks.find(
                (model) => model === event.target.value
              );
              onChange({ ...project, mock: mock ?? null });
            }}
          >
            <option value="" disabled={featured}>
              Nenhum
            </option>
            {showcaseMocks.map((model) => (
              <option value={model} key={model}>
                {models[model]}
              </option>
            ))}
          </select>
        )}
      </EditorialField>
      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          variant="outline"
          className={fieldButton}
          disabled={!featured && (!canPin || !project.mock)}
          onClick={() => pin(!featured)}
        >
          {featured ? "Desafixar destaque" : "Fixar como destaque"}
        </Button>
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="accent-primary"
            checked={project.hidden}
            onChange={(event) =>
              onChange({ ...project, hidden: event.target.checked })
            }
          />
          Ocultar no portfólio
        </label>
      </div>
    </section>
  );
}
