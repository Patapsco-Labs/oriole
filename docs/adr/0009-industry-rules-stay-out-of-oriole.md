# 9. Rules for one industry stay out of Oriole

Date: 2026-12-30
Status: Accepted

## Context

Earlier plans put document-marking components and their fixed colors in Oriole and `tokens`. Most apps have no use for them, their rules are set by outside policy rather than by design, and they would make a general library look like it serves one kind of customer.

## Decision

- Oriole has a generic **Banner**: any text, any colors, top or bottom of the app. AppShell has a `banner` slot for it.
- Marking components, their colors and their rules belong in a separate package that builds on Oriole.
- `tokens` holds only design values. A color fixed by outside policy doesn't go in it.

## Consequences

- An app that needs markings puts that package's banner in AppShell's `banner` slot. Oriole doesn't need to know.
- The build check that locked marking colors is gone from `tokens`; the separate package has to protect its own colors.
- AppShell must keep its banner visible in fullscreen, because apps may rely on it.
