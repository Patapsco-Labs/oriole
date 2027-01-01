---
title: Full color system and its build checks
labels: size:m,area:tokens,ready-for-agent
blocked_by:
milestone: 1
---

## Parent

Spec: @patapsco/tokens (docs/specs/2026-12-11-tokens.md): {{spec:tokens}}

## What to build

Every color token in the tokens spec exists for both themes, and the build refuses token sets that are incomplete, inaccessible or that make two intents look alike.

## Design

Page: [`docs/design/tokens.html`](../../design/tokens.html) · Picture: [`tokens.png`](../../design/img/tokens.png) · How to use them: [`docs/design/README.md`](../../design/README.md)

The scales, semantic colors, intents and data colors on the page are the target. `docs/design/tokens.css` has every value under its final name, and `docs/design/design-sheet-colors.json` has the same scales as data.

## Acceptance criteria

- [ ] All five 12-step scales (sand, river, green, amber, red) for dark and light, designed in OKLCH and output as hex, starting from `docs/design/design-sheet-colors.json` and anchored on the values in the spec
- [ ] Every token in the spec's semantic color table defined for both themes; `warning-on-solid` is dark text
- [ ] Adds four semantic tokens the design sheet needed and the spec now lists: `surface-active`, `input`, `tooltip` with `tooltip-text`, and `scrim`
- [ ] Data colors: the 8-color categorical set, rust and river sequential ramps, river ↔ sand ↔ rust diverging ramp under `--ptp-data-*`
- [ ] Build fails on: a missing semantic token in any theme; any pair in the spec's contrast list below its target (pairs declared in the DTCG source); ΔEOK below 0.12 on the final hexes for any pair of intents within solid or within solid-hover, per theme
- [ ] Each check has a test that feeds it a bad token set and expects the failure
- [ ] Built values match `docs/design/tokens.css`, or the PR lists each one that changed and why

## Values retuned from the first design sheet

Six pairs in the first sheet missed the spec's contrast targets. These replacements fix them, and with them every pair in the spec passes:

| Theme | Token                              | Was       | Now       | Ratio now           |
| ----- | ---------------------------------- | --------- | --------- | ------------------- |
| dark  | `river-10` (`primary-solid-hover`) | `#5989ac` | `#3c6b8d` | 5.71 with white     |
| dark  | `green-10` (`success-solid-hover`) | `#4e8953` | `#306b37` | 6.39 with white     |
| dark  | `red-10` (`danger-solid-hover`)    | `#c5533e` | `#a33320` | 6.88 with white     |
| light | `amber-10` (`warning-solid-hover`) | `#a76a00` | `#c78833` | 6.43 with dark text |
| both  | `border-strong`                    | sand 8    | sand 9    | over 3              |
| both  | `focus-ring`                       | river 8   | river 9   | over 3              |

In the dark theme, step 10 of river, green and red is now darker than step 9. That is on purpose: their white text has to stay readable on hover. Amber has dark text, so its step 10 stays lighter.

Light `river-11` is `#284e6a`, as already in this repo.
