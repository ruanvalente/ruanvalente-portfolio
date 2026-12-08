# ADR 0002 — React Server Components with client islands

- Status: Accepted
- Date: 2026-12-08

## Context

The portfolio is mostly static content with a few interactive spots
(navigation, project filter, contact form). The previous setup wrapped the
whole tree in a client theme provider and loaded `framer-motion` and
`next-themes`, adding JavaScript to every page.

## Decision

Pages stay React Server Components: `app/page.tsx` is a Server Component
that receives the translator as a prop. Client components exist only as
small islands: `Header`, the projects filter, `ContactForm`,
`CopyEmailButton`, and `BackToTopButton`. No new `next/dynamic` or
`Suspense` boundaries are introduced.

## Consequences

- Less client JavaScript shipped; First Load JS stays at or below the
  previous baseline (176 kB).
- Interactive state stays local to each island; no global client store.
- Any future interactive section must justify a new client boundary
  instead of defaulting to one.
