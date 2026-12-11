export const TECH_BADGE = [
  { name: "HTML5" },
  { name: "CSS3" },
  { name: "JavaScript" },
  { name: "TypeScript" },
  { name: "React" },
  { name: "Next.js" },
  { name: "Vue.js" },
  { name: "Angular" },
  { name: "Node.js" },
];

export const SKILL_CATEGORIES: { key: string; items: string[] }[] = [
  {
    key: "skills.architecture",
    items: [
      "skills.item.software-architecture",
      "Micro Frontends",
      "skills.item.component-architecture",
      "skills.item.rest-apis",
      "skills.item.technical-leadership",
    ],
  },
  {
    key: "skills.frontend",
    items: [
      "TypeScript",
      "React",
      "Next.js",
      "Angular",
      "Vue.js",
      "Nuxt",
      "Quasar",
    ],
  },
  {
    key: "skills.backend",
    items: [
      "Node.js",
      "NestJS",
      "Java",
      "Spring",
      "Ruby on Rails",
      "PostgreSQL",
      "Supabase",
    ],
  },
  {
    key: "skills.mobile",
    items: ["Flutter", "Dart", "Ionic"],
  },
  {
    key: "skills.cloud",
    items: [
      "Azure",
      "AWS",
      "Docker",
      "Git",
      "GitHub Actions",
      "CI/CD",
      "Vercel",
    ],
  },
  {
    key: "skills.ai",
    items: [
      "skills.item.ai-agents",
      "skills.item.large-language-models",
      "Model Context Protocol",
      "skills.item.multi-agent-systems",
      "skills.item.agentic-workflows",
    ],
  },
  {
    key: "skills.quality",
    items: [
      "skills.item.automated-testing",
      "skills.item.code-review",
      "skills.item.web-accessibility",
      "skills.item.web-performance",
      "Jest",
      "Vitest",
      "React Testing Library",
    ],
  },
  {
    key: "skills.design",
    items: [
      "Design Systems",
      "Design Tokens",
      "skills.item.product-thinking",
      "skills.item.agile-development",
    ],
  },
];

export const EXPERIENCES = [
  {
    id: "compass",
    isCurrent: true,
    technologies: [
      "React",
      "Next.js",
      "Vue.js",
      "Quasar Framework",
      "TypeScript",
      "JavaScript",
      "HTML5",
      "CSS3",
      "NestJS",
      "Java",
      "Design Systems",
      "Micro Frontends",
      "REST APIs",
      "Oracle Cloud Commerce (OCC)",
      "Web Performance",
      "Accessibility (WCAG)",
      "Clean Code",
      "Code Review",
      "Scrum",
      "Kanban",
    ],
  },
  {
    id: "celk",
    previousRole: "experience.celk.previous",
    isCurrent: false,
    technologies: [
      "React.js",
      "AngularJS",
      "Flutter",
      "Material UI",
      "Java",
      "Spring",
      "MySQL",
      "PostgreSQL",
      "Oracle Database",
      "API Integration",
      "Mobile Development",
      "Web Development",
      "Performance",
      "Responsiveness",
      "Scrum",
      "Kanban",
    ],
  },
  {
    id: "sigtrans",
    isCurrent: false,
    technologies: [
      "Angular",
      "Angular Material",
      "TypeScript",
      "JavaScript",
      "Ionic",
      "HTML5",
      "CSS3",
      "SCSS",
      "Bootstrap",
      "Web Development",
      "Mobile Development",
      "Responsiveness",
      "Code Review",
      "Scrum",
      "Kanban",
    ],
  },
  {
    id: "iago",
    isCurrent: false,
    technologies: [
      "Quasar Framework",
      "JavaScript",
      "AdonisJS",
      "CSS",
      "HTML",
      "Git",
      "GitLab",
      "ESLint",
      "Docker",
      "Web Development",
      "Responsiveness",
      "Code Review",
      "Agile Methodologies",
      "Continuous Integration",
    ],
  },
];

export type ProjectDomain =
  "frontend" | "fullstack" | "backend" | "mobile" | "ai" | "tools";

export type ProjectLink = { href: string; kind: "repository" | "demo" };

export interface Project {
  id: string;
  domain: ProjectDomain;
  title: string;
  descriptionKey: string;
  tags: string[];
  links: ProjectLink[];
}

export const PROJECT_LIST: Project[] = [
  {
    id: "portfolio",
    domain: "frontend",
    title: "Personal Portfolio",
    descriptionKey: "projects.descriptions.portfolio",
    tags: ["Next.js", "Tailwind", "React"],
    links: [{ kind: "demo", href: "https://ruanvalente-portfolio.vercel.app" }],
  },
  {
    id: "daisy-ui-nuxt",
    domain: "frontend",
    title: "DaisyUI Nuxt Application",
    descriptionKey: "projects.descriptions.ecommerce",
    tags: ["Vue.js", "Nuxt", "TypeScript", "CSS", "DaisyUI", "Tailwind"],
    links: [
      {
        kind: "repository",
        href: "https://github.com/ruanvalente/daisy-ui-nuxt",
      },
    ],
  },
  {
    id: "ms-order-service",
    domain: "backend",
    title: "MS Order Service",
    descriptionKey: "projects.descriptions.order-service",
    tags: ["NestJS", "TypeScript", "PostgreSQL", "RabbitMQ", "Docker"],
    links: [
      {
        kind: "repository",
        href: "https://github.com/ruanvalente/ms-customer-order-service",
      },
    ],
  },
  {
    id: "book-challenge",
    domain: "backend",
    title: "Book Challenge",
    descriptionKey: "projects.descriptions.book_challenge",
    tags: ["NestJS", "TypeScript", "MySQL", "Docker"],
    links: [
      {
        kind: "repository",
        href: "https://github.com/ruanvalente/book-challenge-nest",
      },
    ],
  },
  {
    id: "contaai-rails",
    domain: "fullstack",
    title: "ContaAI Rails",
    descriptionKey: "projects.descriptions.contaai_rails",
    tags: ["Ruby", "Rails", "PostgreSQL", "Hotwire"],
    links: [
      {
        kind: "repository",
        href: "https://github.com/ruanvalente/contaai-rails",
      },
    ],
  },
  {
    id: "bunstack-playground",
    domain: "fullstack",
    title: "BunStack Playground",
    descriptionKey: "projects.descriptions.bunstack",
    tags: ["Bun", "Elysia", "React", "TypeScript"],
    links: [
      {
        kind: "repository",
        href: "https://github.com/ruanvalente/bunstack-playground",
      },
    ],
  },
  {
    id: "yube-challenge",
    domain: "frontend",
    title: "Yube Challenge",
    descriptionKey: "projects.descriptions.yube",
    tags: ["React", "TypeScript", "CSS"],
    links: [
      {
        kind: "repository",
        href: "https://github.com/ruanvalente/yube-challenge-frontend",
      },
      {
        kind: "demo",
        href: "https://yube-challenge-frontend-ruanopensuselinux.vercel.app/",
      },
    ],
  },
  {
    id: "ledger-cli",
    domain: "tools",
    title: "Ledger CLI",
    descriptionKey: "projects.descriptions.ledger",
    tags: ["Ruby", "SQLite", "Docker"],
    links: [
      {
        kind: "repository",
        href: "https://github.com/ruanvalente/ledger_api_cli",
      },
    ],
  },
];

export type ShowcaseMock =
  "veropreco" | "ninho" | "diabem" | "diabem-app" | "image-compressor";

export interface ShowcaseItem {
  domain: ProjectDomain;
  id: "vero-preco" | "ninho" | "diabem" | "diabem-app" | "image-compressor";
  title: string;
  descriptionKey: string;
  tags: string[];
  links: ProjectLink[] | null;
  mock: ShowcaseMock;
}

export const SHOWCASE: ShowcaseItem[] = [
  {
    id: "vero-preco",
    domain: "fullstack",
    title: "Ver-o-Preço Marketplace",
    descriptionKey: "projects.descriptions.vero_preco",
    tags: ["Next.js", "TypeScript", "Tailwind", "Supabase"],
    links: [
      {
        kind: "repository",
        href: "https://github.com/ruanvalente/ver-o-preco-marketplace",
      },
      { kind: "demo", href: "https://ver-o-preco-marketplace.vercel.app/" },
    ],
    mock: "veropreco",
  },
  {
    id: "ninho",
    domain: "mobile",
    title: "Ninho",
    descriptionKey: "showcase.ninho.description",
    tags: ["Flutter", "Dart", "Firebase"],
    links: null,
    mock: "ninho",
  },
  {
    id: "diabem",
    domain: "frontend",
    title: "DiaBem",
    descriptionKey: "projects.descriptions.diabem_pwa",
    tags: ["Next.js", "TypeScript", "Tailwind", "PWA"],
    links: [
      { kind: "repository", href: "https://github.com/ruanvalente/diabem" },
      { kind: "demo", href: "https://diabem.vercel.app/" },
    ],
    mock: "diabem",
  },
  {
    id: "diabem-app",
    domain: "mobile",
    title: "DiaBemApp",
    descriptionKey: "projects.descriptions.diabem_app",
    tags: ["SwiftUI", "SwiftData", "iOS", "iPadOS"],
    links: null,
    mock: "diabem-app",
  },
  {
    id: "image-compressor",
    domain: "tools",
    title: "Image Compressor",
    descriptionKey: "projects.descriptions.image_compressor",
    tags: ["Next.js", "TypeScript", "Tailwind", "Sharp"],
    links: [
      {
        kind: "repository",
        href: "https://github.com/ruanvalente/image-compressor",
      },
      { kind: "demo", href: "https://image-compressor-web.netlify.app/" },
    ],
    mock: "image-compressor",
  },
];
