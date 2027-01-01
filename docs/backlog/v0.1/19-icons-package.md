---
title: @patapsco/icons: Oriole's own icon set as a package
labels: size:m,area:icons,ready-for-agent
blocked_by: 09
milestone: later
---

## Parent

Spec: Oriole (docs/specs/2026-12-11-oriole.md): {{spec:oriole}}

## What to build

The 460 icons drawn for Oriole ship as `@patapsco/icons`: icon data with no framework code, in the same format as Lucide and Tabler (ADR 0011). Oriole doesn't depend on it; apps choose it like any other set.

## Already in the repo

`packages/icons/svg/` has the 460 SVG files, and `packages/icons/search-words.json` has the search words for each. They are the source; everything else is generated.

## Design

Page: [`docs/design/icons.html`](../../design/icons.html) · Picture: [`icons.png`](../../design/img/icons.png) · How to use them: [`docs/design/README.md`](../../design/README.md)

The gallery story works like the page: every icon at 16px and 20px under its group, with a search that matches names and search words, and a click that copies the name.

## Acceptance criteria

- [ ] The build turns `packages/icons/svg/*.svg` into icon data, one export per icon, with `stroke-linecap` `butt` and `stroke-linejoin` `miter` on stroked shapes, so apps bundle only the icons they import
- [ ] Each export fits Oriole's `IconData` type, checked by a type test; the package itself depends on nothing
- [ ] Installing `@patapsco/oriole` doesn't install this package, and nothing in Oriole imports it
- [ ] Oriole's built-in icons are generated from the same SVG files, so the two can't drift apart
- [ ] Search words for each icon are available from a separate entry point, so they never reach an app that doesn't ask for them
- [ ] The build fails on a wrong `viewBox`, a duplicate name, or a fixed color; icons use `currentColor` only
- [ ] A Storybook page shows every icon at 16px and 20px in both themes, with search
- [ ] Zero network requests and no runtime dependencies; a changeset is included
- [ ] Looks like `docs/design/icons.html` in dark and light, compact and comfortable; any difference is explained in the PR
