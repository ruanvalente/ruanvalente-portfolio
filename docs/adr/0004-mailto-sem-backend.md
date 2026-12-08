# ADR 0004 — Contact form without a backend

- Status: Accepted
- Date: 2026-12-08

## Context

The contact section needs a form, but the portfolio has no backend,
no email service, and no budget for one. The previous section offered
only a `mailto:` button.

## Decision

The form has no backend: submitting builds a `mailto:` URL to
`contato.ruanvalente@gmail.com` with the name, email, and message
encoded via `encodeURIComponent`, and opens the visitor's email app.
A copy-email button copies the same address with a clipboard fallback
for browsers without `navigator.clipboard`.

## Consequences

- No server, no spam endpoint, no data stored anywhere.
- The visitor needs a configured email app; without one, the mailto
  link does nothing useful, so the copy button is the fallback path.
- A backend form can replace `buildMailto` later without changing the
  section layout.
