# Testing the portfolio

Run `bun run test` for the regular Vitest suite, or `bun run test:coverage`
for the same suite with V8 coverage. The CI test job also checks coverage:
`CI=true bun run test` reproduces that gate locally. Read the summary in
the terminal or open `coverage/index.html` for a per-file breakdown.

- Keep single-module tests next to the source as `<module>.test.ts(x)`.
- Put route, page and cross-module tests in `test/`; name them after the
  flow or contract, not a GitHub issue.
- Write names in English. Include localized output in assertions when
  verifying the Portuguese and English experiences.

The gate includes production TypeScript under `app/`, `components/`,
`constants/`, `context/`, and `lib/`, plus scripts under `scripts/`.
The global minima are 90% statements, lines and functions and 80% branches.
The route layer (`app/`) also has an 85% floor for statements and lines.
Increase the floors as durable behavior tests land rather than excluding
uncovered modules. The bundle-budget tests use a loopback HTTP fixture to
verify compression accounting and rejection of missing or oversized scripts.
`bun run budget` checks the real production Home separately.
