import type { TechnologyCatalog } from "@/lib/technology-catalog";

export function technologyCatalogFixture(): TechnologyCatalog {
  return {
    schemaVersion: 1,
    items: [
      {
        id: "react",
        name: "React",
        alias: "React",
        icon: "React",
        archived: false,
      },
      {
        id: "typescript",
        name: "TypeScript",
        alias: "TypeScript",
        icon: "TypeScript",
        archived: false,
      },
      {
        id: "node-js",
        name: "Node.js",
        alias: "Node.js",
        icon: "Node.js",
        archived: false,
      },
      {
        id: "accessibility",
        name: "Web Accessibility",
        ptBr: "Acessibilidade Web",
        icon: null,
        archived: false,
      },
      {
        id: "agents",
        name: "AI Agents",
        ptBr: "Agentes de IA",
        icon: null,
        archived: false,
      },
      {
        id: "agile",
        name: "Agile Development",
        ptBr: "Desenvolvimento Ágil",
        icon: null,
        archived: false,
      },
    ],
    featured: ["react", "typescript", "node-js"],
    categories: [
      {
        id: "quality",
        name: { en: "Quality", "pt-BR": "Qualidade" },
        description: {
          en: "Areas of study and personal experimentation.",
          "pt-BR": "Áreas de estudo e experimentação pessoal.",
        },
        items: ["typescript", "accessibility", "agents", "agile"],
      },
    ],
  };
}
