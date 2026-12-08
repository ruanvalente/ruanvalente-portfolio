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

export const TABS = [
  { value: "all", label: "All" },
  { value: "react", label: "React" },
  { value: "vue", label: "Vue" },
  { value: "node", label: "Node" },
  { value: "other", label: "Other" },
];

export interface Project {
  title: string;
  descriptionKey: string;
  tags: string[];
  link: string;
  category: string[];
  featured?: boolean;
}

export const PROJECTS: Project[] = [
  {
    title: "Yube Challenge",
    descriptionKey: "projects.descriptions.yube",

    tags: ["React", "TypeScript", "CSS"],
    link: "https://github.com/ruanvalente/yube-challenge-frontend",
    category: ["all", "react"],
  },
  {
    title: "Link Soluções Challenge",
    descriptionKey: "projects.descriptions.link",

    tags: ["JavaScript", "HTML", "CSS"],
    link: "https://github.com/ruanvalente/link-solucoes-challenge-frontend",
    category: ["all", "other"],
  },
  {
    title: "Personal Portfolio",
    descriptionKey: "projects.descriptions.portfolio",

    tags: ["Next.js", "Tailwind", "React"],
    link: "https://ruanvalente-portfolio.vercel.app",
    category: ["all", "react"],
    featured: true,
  },
  {
    title: "DaisyUI Nuxt Application",
    descriptionKey: "projects.descriptions.ecommerce",

    tags: ["Vue.js", "Nuxt", "Pinia", "CSS", "DaisyUI", "Tailwindcss"],
    link: "https://daisy-ui-nuxt.vercel.app",
    category: ["all", "vue"],
  },
  {
    title: "MS Order Service",
    descriptionKey: "projects.descriptions.order-service",

    tags: ["Nest.js", "Typescript", "PostgreSQL", "RabbitMQ", "Docker"],
    link: "https://github.com/ruanvalente/ms-customer-order-service",
    category: ["all", "node"],
  },
  {
    title: "Book Challenge",
    descriptionKey: "projects.descriptions.book_challenge",
    tags: ["Nest.js", "Typescript", "MySQL", "Docker"],
    link: "https://github.com/ruanvalente/book-challenge-nest",
    category: ["all", "node"],
  },
];

export const RECENT_PROJECTS: Project[] = [
  {
    title: "Ver-o-Preço Marketplace",
    descriptionKey: "projects.descriptions.vero_preco",
    tags: ["Next.js", "TypeScript", "Tailwind", "Supabase"],
    link: "https://github.com/ruanvalente/ver-o-preco-marketplace",
    category: ["all", "react"],
  },
  {
    title: "DiaBemApp",
    descriptionKey: "projects.descriptions.diabemapp",
    tags: ["Swift", "SwiftUI", "SwiftData", "XCTest"],
    link: "https://github.com/ruanvalente/diabemapp",
    category: ["all", "other"],
  },
  {
    title: "DiaBem",
    descriptionKey: "projects.descriptions.diabem",
    tags: ["Next.js", "TypeScript", "Tailwind", "PWA"],
    link: "https://github.com/ruanvalente/diabem",
    category: ["all", "react"],
  },
  {
    title: "Image Compressor",
    descriptionKey: "projects.descriptions.image_compressor",
    tags: ["Next.js", "TypeScript", "Tailwind", "Sharp"],
    link: "https://github.com/ruanvalente/image-compressor",
    category: ["all", "react"],
  },
  {
    title: "ContaAI Rails",
    descriptionKey: "projects.descriptions.contaai_rails",
    tags: ["Ruby", "Rails", "PostgreSQL", "Hotwire"],
    link: "https://github.com/ruanvalente/contaai-rails",
    category: ["all", "other"],
  },
  {
    title: "BunStack Playground",
    descriptionKey: "projects.descriptions.bunstack",
    tags: ["Bun", "Elysia", "React", "TypeScript"],
    link: "https://github.com/ruanvalente/bunstack-playground",
    category: ["all", "react"],
  },
];

export type ShowcaseMock = "browser" | "phone";

export interface ShowcaseItem {
  id: "vero-preco" | "ninho" | "diabem" | "image-compressor";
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
    mock: "browser",
  },
  {
    id: "ninho",
    title: "Ninho",
    descriptionKey: "showcase.ninho.description",
    tags: ["Flutter", "Dart"],
    links: null,
    mock: "phone",
  },
  {
    id: "diabem",
    title: "DiaBem",
    descriptionKey: "projects.descriptions.diabem",
    tags: ["Next.js", "TypeScript", "Tailwind", "PWA"],
    links: [
      { href: "https://github.com/ruanvalente/diabem" },
      { href: "https://github.com/ruanvalente/diabemapp" },
    ],
    mock: "phone",
  },
  {
    id: "image-compressor",
    title: "Image Compressor",
    descriptionKey: "projects.descriptions.image_compressor",
    tags: ["Next.js", "TypeScript", "Tailwind", "Sharp"],
    links: [{ href: "https://github.com/ruanvalente/image-compressor" }],
    mock: "browser",
  },
];

export const CHALLENGES = [
  {
    title: "Yube Challenge",
    descriptionKey: "challenges.description.yube",
    category: "frontend",
    tags: ["React", "TypeScript", "CSS"],
    link: "https://github.com/ruanvalente/yube-challenge-frontend",
  },
  {
    title: "Link Soluções",
    descriptionKey: "challenges.description.link",
    category: "frontend",
    tags: ["JavaScript", "HTML", "CSS"],
    link: "https://github.com/ruanvalente/link-solucoes-challenge-frontend",
  },
  {
    title: "Ledger CLI",
    descriptionKey: "challenges.description.ledger",
    category: "backend",
    tags: ["Ruby", "SQLite", "Docker"],
    link: "https://github.com/ruanvalente/ledger_api_cli",
  },
  {
    title: "Desafio Técnico - Desenvolvedor Backend",
    descriptionKey: "challenges.description.book_challenge",
    category: "backend",
    tags: ["Nest.js", "Typescript", "MySQL", "Docker"],
    link: "https://github.com/ruanvalente/book-challenge-nest",
  },
] as const;
