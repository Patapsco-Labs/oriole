---
title: Fonts and the size and spacing scale
labels: size:m,area:tokens,ready-for-agent
blocked_by:
milestone: 1
---

## Parent

Spec: @patapsco/tokens (docs/specs/2026-12-11-tokens.md): {{spec:tokens}}

## What to build

Patapsco type and sizing work offline: IBM Plex ships in the package, and every size, spacing, motion, elevation and stacking token follows the scale in the tokens spec.

## Design

Page: [`docs/design/tokens.html`](../../design/tokens.html) · Picture: [`tokens.png`](../../design/img/tokens.png) · How to use them: [`docs/design/README.md`](../../design/README.md)

See Type, Spacing, Sizes and Elevation on the page. `docs/design/tokens.css` has working values for all of them under their final names, including the five elevation levels in both themes. Every component page uses 14px text in both densities; check that Plex still fits in `menu.html` and `button.html` at compact.

## Acceptance criteria

- [ ] IBM Plex Sans and IBM Plex Mono `.woff2` files (Latin and Latin Extended) ship in the package, with an opt-in `fonts.css`; the font license is included
- [ ] Fallback stacks use `size-adjust` and ascent, descent and line-gap overrides so the layout holds without the web font
- [ ] Tokens: `--ptp-font-ui`, `--ptp-font-mono`, `--ptp-font-numeric` (tabular numbers), text 12/14/16px, line height 1.28581
- [ ] Spacing base 4px with steps 1–12; control height `md` 24px compact / 30px comfortable and `lg` 30px / 40px, no `sm`; row height 24/30px; navbar 40/50px; icons 16/20px; radius 4px and full; 1px borders
- [ ] Motion 100ms with the spec's `--ptp-ease` curve, zero under `prefers-reduced-motion`; five elevation levels; `--ptp-z-*` stacking in steps of 10 with banner highest
- [ ] A test fails if any interactive size token is below 24px
