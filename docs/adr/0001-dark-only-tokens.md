# ADR 0001 — Dark-only rebrand tokens

- Status: Superseded (tokens) by ADR 0006 — the dark-only decision stands
- Date: 2026-12-08

## Context

The rebrand follows Dribbble shot 26448342: black background `#040404`,
terracotta accents, italic serif highlights. The previous portfolio shipped a
light theme by default with a dark variant behind a theme toggle, and the
terracotta `#B15C41` measured 4.37:1 on `#040404`, below WCAG AA for body
text.

## Decision

The site is dark-only. Design tokens are redefined in `app/globals.css`
(`--background #040404`, `--foreground #F5EFEA`,
`--muted-foreground #B4ADA5`, `--primary #D08A6E`,
`--primary-foreground #040404`, `--ring #E5B8A6`, `--card #121110`,
`--border 27 35% 93.9%`), the `.dark` block and
`darkMode: ["class"]` are removed, and the theme toggle is deleted. The
pure clay tones `#B15C41` / `#623729` are decoration only, never body text
or button fills. Note: `--border` holds the full HSL color; translucency
is applied at the usage sites (e.g. `border-border/80`), not in the token
itself.

## Consequences

- One theme to maintain and test; no flash of wrong theme on load.
- Text contrast is AA or better by measurement: `#F5EFEA` 17.98:1,
  `#B4ADA5` 9.24:1, `#D08A6E` 7.36:1 on `#040404`.
- Users who preferred the light theme lose that option; accepted by the
  owner at the human gate (decision D4).
