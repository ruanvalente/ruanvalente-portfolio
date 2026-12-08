# ADR 0006 — Prototype tokens correction

- Status: Accepted
- Date: 2026-12-08

## Context

The visual audit of the rebrand (Luna, 2026-12-08, findings V-02/V-03)
measured the implemented tokens against the approved prototype
(`portfolio-ruan-valente-nova-interface`, Dribbble shot 26448342) and found
them wrong: background `#040404` instead of `#101010`, accent `#D08A6E`
instead of `#c49a72`, terracotta-filled primary buttons instead of the
prototype's white buttons, Plus Jakarta Sans instead of Archivo, and a
fixed-size H1 instead of the prototype's fluid clamp.

## Decision

Tokens are redefined in `app/globals.css` to the prototype's real values
(`--background #101010`, `--foreground #f4f1ec`, `--card #1b1b1b`,
`--surface-dim #161616`, `--muted-foreground #a79f95`,
`--primary #c49a72`, `--primary-foreground #101010`, `--clay #9c6b4a`,
`--clay-deep #7d5439`, `--ring #c49a72`, `--border 0 0% 18%`,
`--container 70rem` / 1120px). The `default` button variant becomes a
white pill (`bg-white`, text `#111`, radius 999px); no terracotta-filled
button remains. Sans typography switches to Archivo loaded as a variable
font via `next/font/google` (H1 weight 550); Playfair Display italic stays
for highlights only, JetBrains Mono stays. H1 is
`clamp(2.7rem, 5.6vw, 4.4rem)` at weight 550 with line-height 1.05, H2s
drop from bold to semibold, card radius becomes 22px (`1.375rem`), and
`themeColor`/manifest/OG image move to `#101010` with accent `#c49a72`
and bar `#9c6b4a`. One custom breakpoint is added: `wide: 920px`, used
only by the hero, showcase and navigation. The pure clay tones `#9c6b4a` /
`#7d5439` stay decoration or large-text only, never body text or button
fills. ADR 0001 is superseded in its tokens; its dark-only decision was
later superseded by ADR 0007.

## Consequences

- The page matches the approved prototype's palette, type and spacing.
- Text contrast stays AA or better by measurement: `#f4f1ec` 16.89:1,
  `#a79f95` 7.28:1, `#c49a72` 7.44:1 on `#101010`; white on `#111` for the
  primary button is 18.88:1.
- Archivo as a variable font keeps a single font file for all weights;
  if the variable load ever fails the build, the fallback is the static
  400/500/600/700 weights.
