# ADR 0003 — Honest showcase without invented screenshots

- Status: Accepted
- Date: 2026-12-08

## Context

The rebrand brief asks for a featured showcase (Ver-o-Preço, Ninho,
DiaBem, Image Compressor), but no real screenshots or live demos exist
for these projects, and the Ninho repository is not public.

## Decision

The showcase uses CSS/SVG layout mocks (`browser`, `phone`, `cards`)
that represent the layout, never a fake screenshot. Ver-o-Preço links
only to its real GitHub repository; DiaBem links to its two real
repositories (`diabem` and `diabemapp`); the Ninho card has no external
link and states that the repository is not public yet. No
`liveDemoUrl`, case-study link, testimonial, year, or client is
invented.

## Consequences

- Nothing on the page claims a demo or screenshot that does not exist.
- Real screenshots can replace the mocks later without changing the
  data contract (`SHOWCASE` in `constants/config.ts`).
- The Ninho card stays linkless until the owner provides a public URL
  (human-gate item).
