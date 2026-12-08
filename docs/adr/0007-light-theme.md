# ADR 0007 — Light theme support

- Status: Accepted
- Date: 2026-12-08

## Context

The portfolio previously supported only the dark palette. The owner asked for
a light option while keeping the current dark appearance available.

## Decision

Add a semantic light palette in `app/globals.css`, selected through
`data-theme="light"`. The default `system` preference follows
`prefers-color-scheme`; users can also explicitly choose light or dark. A theme
selector in the header updates the document, browser theme color, and a
one-year preference cookie. The server and CSS apply the saved or system
preference before rendering to avoid a theme flash.

## Consequences

- The existing dark palette remains available and unchanged.
- Light and dark share semantic component tokens, including buttons and text.
- The system, light, and dark options are available on desktop and in the
  mobile menu.
- Users without a saved preference follow their operating system's theme.
