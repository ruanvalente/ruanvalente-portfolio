# Ruan Valente Portfolio

Ruan Valente’s software engineering portfolio, with a focus on frontend engineering and software architecture. Built with Next.js (App Router), TypeScript, and Tailwind CSS.

## 🚀 Features

- Responsive design
- Light, dark, and system themes with terracotta accents
- Internationalization with shareable canonical routes: English at `/` and Brazilian Portuguese at `/pt-br`. The URL determines the language, including for visitors with an old language cookie.
- Project catalog organized by engineering domain
- Modern UI components with Radix UI
- Type-safe with TypeScript
- Styled with Tailwind CSS 4 (Safari 16.4+, Chrome 111+, Firefox 128+)

## 🛠 Tech Stack

- Next.js (App Router)
- React 19
- TypeScript
- Tailwind CSS
- Radix UI (shadcn/ui)

## 🔧 Getting Started

Prerequisites: Bun 1.3.6 (pinned in `package.json`) and a Node.js version
supported by the locked toolchain:

- Node.js 22.x starting at 22.22.2.
- Node.js 24.x starting at 24.15.0.
- Node.js 26 or later, subject to the requirements of future toolchain updates.

These versions reflect the current locked toolchain, including jsdom.
Do not put this local support range in `engines.node`: Vercel can use
that field to [override the project's deployment runtime](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions#version-overrides-in-packagejson).

When updating the toolchain, repeat the smoke check on the oldest supported
Node.js version:

```bash
node --version
bun --version
bun install --frozen-lockfile
bun run lint
bun run format:check
bun run typecheck
CI=true bun run test
bun run build
bun run budget:check
```

To upgrade Bun, change `packageManager` in a dedicated PR. Use that Bun
version to regenerate `bun.lock` if needed, then verify
`bun install --frozen-lockfile` and wait for CI before merging. GitHub Actions
reads the version from `packageManager`; do not set a second pin in the workflow.

1. Clone the repository:

```bash
git clone https://github.com/ruanvalente/ruanvalente-portfolio.git
cd ruanvalente-portfolio
```

2. Install dependencies:

```bash
bun install
```

3. Run the development server:

```bash
bun run dev
```

4. Open [http://localhost:3000](http://localhost:3000) in your browser.

## 📝 Scripts

- `bun run dev` - Starts development server
- `bun run build` - Creates production build
- `bun run start` - Starts production server
- `bun run lint` - Runs ESLint (flat config, `--max-warnings=0`)
- `bun run format` - Formats code with Prettier
- `bun run format:check` - Checks formatting with Prettier
- `bun run typecheck` - Runs the native TypeScript 7 compiler without emitting files
- `bun run test` - Runs Vitest
- `bun run test:e2e` - Runs the [browser smoke tests](docs/testing.md#browser-smoke-tests) against an existing production build
- `bun run budget` - Builds and checks the Home JavaScript budget
- `bun run budget:check` - Checks the existing production build, as CI does

TypeScript 6 stays installed for the JavaScript compiler API used by ESLint and
Next.js. Use `bun run typecheck` to run TypeScript 7 explicitly, because both
versions provide a `tsc` binary. Remove the split once both tools support the
native compiler.

The Home budget caps the combined response bodies of unique, modern JavaScript
URLs referenced by the initial `/` HTML at 250,000 bytes, using gzip negotiation.
It excludes inline code, `nomodule` fallbacks, and scripts loaded later by
interaction. The Next.js 16.5.1 Turbopack baseline is about 244 kB. This is not
the former Next.js build-report metric; the limits should not be compared.
Keep `next` and `eslint-config-next` aligned. Dependabot groups them into one
reviewable update without changing how CI measures the Home.

## 📂 Project Structure

```
├── app/               # Next.js App Router (layout, page, globals.css)
├── components/        # React components (shared sections + ui)
├── constants/         # Constants and translations
├── context/          # React context providers
├── lib/              # Utility functions
├── public/           # Static assets
├── types/            # Shared TypeScript types
└── test/             # Cross-module and route tests
```

## Conventions

### Experience content

`content/experiences.json` is the source of truth for the career section. The
order of the array is the public display order and each item's `id` stays
stable when its text changes. Company, dates and technologies are shared;
the title and description have separate `en` and `pt-BR` values. Use
`YYYY-MM` for dates and `null` for an ongoing role. Run `bun run test` to
validate changes; the app also validates this file when it loads the section.

### Translations (`t`)

- Client components get `t` from `useLanguage()` (`@/context/language-context`), as `Header` and `Footer` do.
- Server components receive `t` as a prop only for their own strings; they never pass `t` down just to pass it on.
- `ShowcaseCard` and the showcase mocks are client components: the card has `"use client"` and reads `t` via `useLanguage()`; the mocks are client by import from the card, so they also read `t` via `useLanguage()` instead of receiving it as a prop.
- `t={t}` appears only in `app/page.tsx` in production code, which passes the server translator to the (server) sections.

### Icons

- Use Lucide (`lucide-react`) for UI icons.
- Use `react-icons` for brand icons: Simple Icons for technology badges and Font Awesome 6 for GitHub, LinkedIn, and Instagram.

### Admin sign-in

The private owner sign-in is disabled by default. See the [admin authentication guide](docs/admin-auth.md) for activation, safe local QA, and session recovery. The [private drafts guide](docs/admin-drafts.md) covers storage, conflicts, and safe discard.

## 📄 License

This project is licensed under the MIT License.

## 👤 Author

**Ruan Valente**

- LinkedIn: [linkedin.com/in/ruan-valente](https://www.linkedin.com/in/ruan-valente)
- GitHub: [github.com/ruanvalente](https://github.com/ruanvalente)
- Email: contato.ruanvalente@gmail.com

## ✨ Quote

> "Todas as vossas coisas sejam feitas com amor."
> _I Coríntios 16:14_

---

<p align="center">
Made with ❤️ by <b>Ruan Valente in 2025</b> 👋🏽
</p>
