---
title: Icon (Tabler), Panel and Divider
labels: size:s,area:oriole,ready-for-agent
blocked_by: 02 04
milestone: 2
---

## Parent

Spec: Oriole (docs/specs/2026-12-11-oriole.md): {{spec:oriole}}

## What to build

The rest of v0.1's plain-markup components: Icon renders Tabler outline icons with no network access, and Panel and Divider give widgets their containers.

## Design

Page: [`docs/design/icon-panel-divider.html`](../../design/icon-panel-divider.html) · Picture: [`icon-panel-divider.png`](../../design/img/icon-panel-divider.png) · How to use them: [`docs/design/README.md`](../../design/README.md)

- **Icon:** 16px, or 20px at `lg`, always in the current text color.
- **Panel:** `surface` fill, `border-subtle` edge, 4px corners and no shadow. The header has a 16px, 600 weight title with room for an icon before it and actions at the end, and a line below it. The body has 12px padding, 16px when comfortable. Both parts are optional.
- **Divider:** 1px. Horizontal uses `border-subtle`; vertical uses `border`, because short lines need more contrast.

The pictures use Oriole's own icons, which arrive in ticket 19. Until then, use the Tabler icon with the closest meaning. The Button in the panel header is only an example of an action; build Panel without it.

## Acceptance criteria

- [ ] `Icon` renders Tabler SVG data (bundled, no CDN) sized from `--ptp-icon-size` tokens; accepts Oriole's `IconData` type (`viewBox` plus a list of SVG paths, each stroked or filled, and whether line ends are round or square), defined in Oriole's icon module; Tabler icons are converted to it at build time so `@patapsco/icons` can plug in later with the same shape
- [ ] Decorative icons are hidden from screen readers; labeled icons get an accessible name
- [ ] `Panel` (with header and body parts) and `Divider` (horizontal and vertical) with documented `--ori-*` variables
- [ ] Stories in both themes and densities; axe clean
- [ ] `IconData` can hold both sets: Tabler icons are strokes with round ends, and Oriole’s mix strokes with square ends and solid shapes
- [ ] Looks like `docs/design/icon-panel-divider.html` in dark and light, compact and comfortable; any difference is explained in the PR
