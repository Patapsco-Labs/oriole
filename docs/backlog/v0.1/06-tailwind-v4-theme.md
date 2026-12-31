---
title: Tailwind v4 theme
labels: size:s,area:tokens,ready-for-agent
blocked_by: 03 04
milestone: later
---

## Parent

Spec: @patapsco/tokens (docs/specs/2026-12-11-tokens.md): {{spec:tokens}}

## What to build

Teams using Tailwind can write `bg-surface text-muted h-control` and get Patapsco values that follow theme and density.

## Design

Page: [`docs/design/icon-panel-divider.html`](../../design/icon-panel-divider.html) · Picture: [`icon-panel-divider.png`](../../design/img/icon-panel-divider.png) · How to use them: [`docs/design/README.md`](../../design/README.md)

Use the Panel with a header as the fixture. Rebuilt with only Tailwind utilities, it should look the same as on the page in both themes.

## Acceptance criteria

- [ ] A Tailwind v4 theme file using `@theme inline` maps colors, spacing, radius and fonts to semantic `--ptp-*` variables, plus data colors
- [ ] Tailwind's default palette stays available; an opt-in strict variant replaces it
- [ ] A fixture build test confirms utilities resolve to `var(--ptp-*)` and change under `data-ptp-theme`
- [ ] Tailwind is not a dependency of the tokens package
