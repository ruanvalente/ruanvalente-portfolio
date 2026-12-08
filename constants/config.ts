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
    key: "skills.frontend",
    items: [
      "HTML5",
      "CSS3",
      "JavaScript",
      "TypeScript",
      "Responsive Design",
      "Accessibility",
    ],
  },
  {
    key: "skills.frameworks",
    items: ["React", "Next.js", "Vue.js", "Angular", "Quasar"],
  },
  {
    key: "skills.ai",
    items: [
      "LLM Integration",
      "AI Agents",
      "Prompt Engineering",
      "RAG",
      "MCP",
      "Ollama",
    ],
  },
  {
    key: "skills.design",
    items: [
      "UI/UX",
      "Design Systems",
      "Design Tokens",
      "Component Architecture",
      "Product Thinking",
      "User-Centered Development",
      "Figma",
    ],
  },
  {
    key: "skills.tools",
    items: ["Git", "Vite", "Webpack", "Jest", "Testing Library", "Docker"],
  },
  {
    key: "skills.other",
    items: ["Performance", "SEO", "Clean Code", "Agile (Scrum/Kanban)"],
  },
];

export const EXPERIENCES = [
  {
    title: "Desenvolvedor FrontEnd Pleno",
    company: "Compass UOL",
    period: "out 2022 - current",
    description:
      "Developed responsive web applications and maintained existing codebases. Collaborated with designers and backend developers to implement new features and improve user experience.",
    technologies: [
      "React",
      "Next.js",
      "Vue.js",
      "Quasar Framework",
      "TypeScript",
      "JavaScript",
      "HTML5",
      "CSS3",
      "Nest.js",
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
    title: "Desenvolvedor FrontEnd II",
    company: "CELK Sistemas",
    period: "jul 2021 - out 2022",
    description:
      "Experienced in developing and maintaining web and mobile applications within the public health management sector. Skilled in building intuitive and high-performance user interfaces while ensuring seamless system functionality.",
    technologies: [
      "React.js",
      "Angular.js",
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
    title: "Desenvolvedor Web FrontEnd JR",
    company: "Consórcio SIGTRANS",
    period: "dez 2020 - jul 2021",
    description:
      "Developed responsive web applications and maintained existing codebases. Collaborated with designers and backend developers to implement new features and improve user experience.",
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
    title: "Desenvolvedor JR",
    company: "Iago Cavalcante Desenvolvimento e Consultoria",
    period: "set 2018 - nov 2020",
    description:
      "Started my professional journey building web interfaces and learning modern frontend technologies. Participated in code reviews and improved my skills in JavaScript and CSS.",
    technologies: [
      "Quasar Framework",
      "JavaScript",
      "Adonis.js",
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

export interface Project {
  title: string;
  descriptionKey: string;
  tags: string[];
  links: { href: string }[];
}

export const CURATED_TOTAL = 9;

export const PROJECT_LIST: Project[] = [
  {
    title: "Personal Portfolio",
    descriptionKey: "projects.descriptions.portfolio",
    tags: ["Next.js", "Tailwind", "React"],
    links: [{ href: "https://ruanvalente-portfolio.vercel.app" }],
  },
  {
    title: "DaisyUI Nuxt Application",
    descriptionKey: "projects.descriptions.ecommerce",
    tags: ["Vue.js", "Nuxt", "Pinia", "CSS", "DaisyUI", "Tailwindcss"],
    links: [{ href: "https://daisy-ui-nuxt.vercel.app" }],
  },
  {
    title: "MS Order Service",
    descriptionKey: "projects.descriptions.order-service",
    tags: ["Nest.js", "Typescript", "PostgreSQL", "RabbitMQ", "Docker"],
    links: [
      { href: "https://github.com/ruanvalente/ms-customer-order-service" },
    ],
  },
  {
    title: "Book Challenge",
    descriptionKey: "projects.descriptions.book_challenge",
    tags: ["Nest.js", "Typescript", "MySQL", "Docker"],
    links: [{ href: "https://github.com/ruanvalente/book-challenge-nest" }],
  },
  {
    title: "ContaAI Rails",
    descriptionKey: "projects.descriptions.contaai_rails",
    tags: ["Ruby", "Rails", "PostgreSQL", "Hotwire"],
    links: [{ href: "https://github.com/ruanvalente/contaai-rails" }],
  },
  {
    title: "BunStack Playground",
    descriptionKey: "projects.descriptions.bunstack",
    tags: ["Bun", "Elysia", "React", "TypeScript"],
    links: [{ href: "https://github.com/ruanvalente/bunstack-playground" }],
  },
  {
    title: "Yube Challenge",
    descriptionKey: "projects.descriptions.yube",
    tags: ["React", "TypeScript", "CSS"],
    links: [{ href: "https://github.com/ruanvalente/yube-challenge-frontend" }],
  },
  {
    title: "Link Soluções",
    descriptionKey: "projects.descriptions.link",
    tags: ["JavaScript", "HTML", "CSS"],
    links: [
      {
        href: "https://github.com/ruanvalente/link-solucoes-challenge-frontend",
      },
    ],
  },
  {
    title: "Ledger CLI",
    descriptionKey: "projects.descriptions.ledger",
    tags: ["Ruby", "SQLite", "Docker"],
    links: [{ href: "https://github.com/ruanvalente/ledger_api_cli" }],
  },
];

export type ShowcaseMock =
  "veropreco" | "ninho" | "diabem" | "diabem-app" | "image-compressor";

export interface ShowcaseItem {
  id: "vero-preco" | "ninho" | "diabem" | "diabem-app" | "image-compressor";
  title: string;
  descriptionKey: string;
  tags: string[];
  links: { href: string }[] | null;
  mock: ShowcaseMock;
}

export const SHOWCASE: ShowcaseItem[] = [
  {
    id: "vero-preco",
    title: "Ver-o-Preço Marketplace",
    descriptionKey: "projects.descriptions.vero_preco",
    tags: ["Next.js", "TypeScript", "Tailwind", "Supabase"],
    links: [{ href: "https://github.com/ruanvalente/ver-o-preco-marketplace" }],
    mock: "veropreco",
  },
  {
    id: "ninho",
    title: "Ninho",
    descriptionKey: "showcase.ninho.description",
    tags: ["Flutter", "Dart"],
    links: null,
    mock: "ninho",
  },
  {
    id: "diabem",
    title: "DiaBem",
    descriptionKey: "projects.descriptions.diabem_pwa",
    tags: ["Next.js", "TypeScript", "Tailwind", "PWA"],
    links: [{ href: "https://github.com/ruanvalente/diabem" }],
    mock: "diabem",
  },
  {
    id: "diabem-app",
    title: "DiaBemApp",
    descriptionKey: "projects.descriptions.diabem_app",
    tags: ["SwiftUI", "SwiftData", "iOS", "iPadOS"],
    links: [{ href: "https://github.com/ruanvalente/diabemapp" }],
    mock: "diabem-app",
  },
  {
    id: "image-compressor",
    title: "Image Compressor",
    descriptionKey: "projects.descriptions.image_compressor",
    tags: ["Next.js", "TypeScript", "Tailwind", "Sharp"],
    links: [{ href: "https://github.com/ruanvalente/image-compressor" }],
    mock: "image-compressor",
  },
];

export const CHALLENGES = [
  {
    title: "Yube Challenge",
    category: "frontend",
    tags: ["React", "TypeScript", "CSS"],
    link: "https://github.com/ruanvalente/yube-challenge-frontend",
  },
  {
    title: "Link Soluções",
    category: "frontend",
    tags: ["JavaScript", "HTML", "CSS"],
    link: "https://github.com/ruanvalente/link-solucoes-challenge-frontend",
  },
  {
    title: "Ledger CLI",
    category: "backend",
    tags: ["Ruby", "SQLite", "Docker"],
    link: "https://github.com/ruanvalente/ledger_api_cli",
  },
  {
    title: "Book Challenge",
    category: "backend",
    tags: ["Nest.js", "Typescript", "MySQL", "Docker"],
    link: "https://github.com/ruanvalente/book-challenge-nest",
  },
] as const;
