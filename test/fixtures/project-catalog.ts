import type { Project, ProjectCatalog } from "@/lib/project-catalog";

export function projectExample(
  id: string,
  title: string,
  fields: Partial<Project> = {}
): Project {
  return {
    id,
    domain: "frontend",
    hidden: false,
    translations: {
      en: { title, description: "A synthetic example." },
      "pt-BR": { title, description: "Um exemplo fictício." },
    },
    technologies: [],
    links: [],
    mock: null,
    ...fields,
  };
}

const repo = (name: string) =>
  ({
    kind: "repository",
    href: `https://github.com/ruanvalente/${name}`,
  }) as const;
const demo = (href: string) => ({ kind: "demo", href }) as const;

export function projectCatalogFixture(): ProjectCatalog {
  const featured = [
    projectExample("vero-preco", "Ver-o-Preço Marketplace", {
      mock: "veropreco",
      domain: "fullstack",
      links: [
        repo("ver-o-preco-marketplace"),
        demo("https://example.com/marketplace"),
      ],
    }),
    projectExample("ninho", "Ninho", { mock: "ninho", domain: "mobile" }),
    projectExample("diabem", "DiaBem", {
      mock: "diabem",
      links: [repo("diabem"), demo("https://example.com/diabem")],
    }),
    projectExample("diabem-app", "DiaBemApp", {
      mock: "diabem-app",
      domain: "mobile",
      translations: {
        en: { title: "DiaBemApp", description: "An iOS/iPadOS app." },
        "pt-BR": {
          title: "DiaBemApp",
          description: "Aplicativo iOS/iPadOS para acompanhar a rotina.",
        },
      },
    }),
    projectExample("image-compressor", "Image Compressor", {
      mock: "image-compressor",
      domain: "tools",
      links: [repo("image-compressor"), demo("https://example.com/compressor")],
    }),
  ];

  return {
    schemaVersion: 1,
    projects: [
      projectExample("book-challenge", "Book Challenge", {
        domain: "backend",
        links: [repo("book-challenge-nest")],
      }),
      projectExample("portfolio", "Personal Portfolio", {
        links: [demo("https://example.com/portfolio")],
      }),
      ...featured,
    ],
    featured: featured.map(({ id }) => id),
  };
}
