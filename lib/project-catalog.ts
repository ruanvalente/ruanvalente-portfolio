import type { Language } from "@/types";

export const projectDomains = [
  "frontend",
  "fullstack",
  "backend",
  "mobile",
  "ai",
  "tools",
] as const;
export const showcaseMocks = [
  "meu-ritmo",
  "veropreco",
  "ninho",
  "diabem",
  "diabem-app",
  "image-compressor",
] as const;
export const projectLimits = {
  projects: 60,
  title: 120,
  description: 600,
  links: 3,
  technologies: 40,
  featured: 12,
} as const;
export type ProjectDomain = (typeof projectDomains)[number];
export type ShowcaseTemplate = (typeof showcaseMocks)[number];
export type ProjectLink = { kind: "repository" | "demo"; href: string };
type ProjectText = { title: string; description: string };

export type Project = {
  id: string;
  domain: ProjectDomain;
  hidden: boolean;
  translations: Record<Language, ProjectText>;
  technologies: string[];
  links: ProjectLink[];
  mock: ShowcaseTemplate | null;
};

export type ProjectCatalog = {
  schemaVersion: 1;
  projects: Project[];
  featured: string[];
};

export type ShowcaseModel = ProjectText & {
  id: string;
  domain: ProjectDomain;
  mock: ShowcaseTemplate;
  tags: string[];
  links: ProjectLink[];
};

export class ProjectCatalogError extends Error {}

function record(input: unknown) {
  if (!input || typeof input !== "object" || Array.isArray(input))
    throw new ProjectCatalogError("Dados de projetos inválidos.");
  return input as Record<string, unknown>;
}

function items(input: unknown, max: number) {
  if (!Array.isArray(input) || input.length > max)
    throw new ProjectCatalogError("Limite de itens excedido no catálogo.");
  return input as unknown[];
}

function id(input: unknown) {
  if (typeof input !== "string" || !/^[a-z0-9][a-z0-9-]{0,63}$/.test(input))
    throw new ProjectCatalogError(
      "Identificador de projeto ou tecnologia inválido."
    );
  return input;
}

function distinct<T>(values: T[], message: string) {
  if (new Set(values).size !== values.length)
    throw new ProjectCatalogError(message);
  return values;
}

function projectText(input: unknown, limit: number) {
  if (typeof input !== "string" || input.length > limit)
    throw new ProjectCatalogError("Um texto do projeto excede o limite.");
  return input.trim();
}

function translation(input: unknown): ProjectText {
  const { title, description } = record(input);
  return {
    title: projectText(title, projectLimits.title),
    description: projectText(description, projectLimits.description),
  };
}

function choice<const T extends string>(
  input: unknown,
  options: readonly T[]
): input is T {
  return typeof input === "string" && options.includes(input as T);
}

function externalUrl(value: string) {
  try {
    return new URL(value);
  } catch {
    return null;
  }
}

export function isProjectLink(href: string, kind: ProjectLink["kind"]) {
  if (href.length > 500 || /[\s\\]/.test(href)) return false;
  const url = externalUrl(href);
  if (
    !url ||
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.port
  )
    return false;
  if (
    !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(url.hostname) ||
    url.hostname.endsWith(".localhost")
  )
    return false;
  if (kind === "demo") return true;
  return (
    url.hostname === "github.com" &&
    /^\/[\w.-]+\/[\w.-]+\/?$/.test(url.pathname) &&
    !url.search &&
    !url.hash
  );
}

function parseLink(input: unknown): ProjectLink {
  const { kind, href } = record(input);
  if (kind !== "repository" && kind !== "demo")
    throw new ProjectCatalogError(
      "Escolha repositório ou demonstração para o link."
    );
  if (typeof href !== "string" || !isProjectLink(href.trim(), kind))
    throw new ProjectCatalogError(
      "Use um link HTTPS válido; repositórios devem apontar para um projeto no GitHub."
    );
  return { kind, href: href.trim() };
}

function parseProject(input: unknown): Project {
  const {
    id: key,
    domain,
    hidden,
    translations,
    technologies,
    links,
    mock,
  } = record(input);
  if (!choice(domain, projectDomains) || typeof hidden !== "boolean")
    throw new ProjectCatalogError("Categoria ou visibilidade inválida.");
  if (mock !== null && !choice(mock, showcaseMocks))
    throw new ProjectCatalogError("Escolha um modelo de destaque existente.");
  const copy = record(translations);
  const projectLinks = items(links, projectLimits.links).map(parseLink);
  distinct(
    projectLinks.map(({ href }) => href),
    "O mesmo link aparece duas vezes no projeto."
  );
  return {
    id: id(key),
    domain,
    hidden,
    translations: {
      en: translation(copy.en),
      "pt-BR": translation(copy["pt-BR"]),
    },
    technologies: distinct(
      items(technologies, projectLimits.technologies).map(id),
      "Uma tecnologia aparece duas vezes no projeto."
    ),
    links: projectLinks,
    mock,
  };
}

export function completeProject(project: Project, language: Language) {
  const { title, description } = project.translations[language];
  return Boolean(title.trim() && description.trim());
}

export function publishableProjects({ projects }: ProjectCatalog) {
  return projects.every(
    (project) =>
      project.hidden ||
      (completeProject(project, "pt-BR") && completeProject(project, "en"))
  );
}

export function parseProjectCatalog(
  input: unknown,
  draft = false
): ProjectCatalog {
  const { schemaVersion, projects: raw, featured: ordered } = record(input);
  if (schemaVersion !== 1)
    throw new ProjectCatalogError("Versão do catálogo de projetos inválida.");
  const projects = items(raw, projectLimits.projects).map(parseProject);
  distinct(
    projects.map((project) => project.id),
    "Identificador de projeto duplicado."
  );
  const featured = distinct(
    items(ordered, projectLimits.featured).map(id),
    "Projeto destacado mais de uma vez."
  );
  const index = new Map(projects.map((project) => [project.id, project]));
  if (featured.some((key) => !index.get(key)?.mock))
    throw new ProjectCatalogError(
      "Cada destaque precisa de um projeto e um modelo existentes."
    );
  const catalog: ProjectCatalog = { schemaVersion, projects, featured };
  if (!draft && !publishableProjects(catalog))
    throw new ProjectCatalogError(
      "Complete os dois idiomas dos projetos visíveis."
    );
  return catalog;
}

export function displayedProjects(catalog: ProjectCatalog) {
  const visible = catalog.projects.filter(({ hidden }) => !hidden);
  const index = new Map(visible.map((project) => [project.id, project]));
  const featured = catalog.featured.flatMap((key) => {
    const project = index.get(key);
    return project?.mock ? [{ ...project, mock: project.mock }] : [];
  });
  const featuredIds = new Set(catalog.featured);
  return {
    featured,
    regular: visible.filter(({ id }) => !featuredIds.has(id)),
  };
}
