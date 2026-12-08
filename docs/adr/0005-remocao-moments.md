# ADR 0005 — Remove the moments photo effect

- Status: Accepted
- Date: 2026-12-08

## Context

The hero portrait used a `moments` photo-develop effect: three module
preload links, a `moments.js` loader script, an inline `motion-head`
script that gated the hero entrance on `documentElement` classes, and
a `public/moments/` asset tree. It added render-blocking work and
JavaScript to every page load for a decorative effect.

## Decision

Remove `public/moments/` entirely, the module preloads, the
`moments-loader` script, and the `motion-head` script from
`app/layout.tsx`. The hero entrance is now a direct CSS animation in
`app/globals.css`, and the portrait is a plain optimized `next/image`.
The localStorage-to-cookie language migration script and the JSON-LD
script are kept.

## Consequences

- Fewer requests and no JS gate on first paint; the hero animates
  with CSS only and stays still under `prefers-reduced-motion`.
- The film-develop effect is gone; if the owner wants it back, it
  must be reintroduced as a progressive enhancement that never blocks
  content.
