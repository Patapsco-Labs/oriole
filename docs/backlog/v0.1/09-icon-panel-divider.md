---
title: Icon for any icon set, Panel and Divider
labels: size:s,area:oriole,ready-for-agent
blocked_by: 02 04
milestone: 2
---

## Parent

Spec: Oriole (docs/specs/2026-12-11-oriole.md): {{spec:oriole}}

## What to build

The rest of v0.1's plain-markup components. Icon draws an icon from any set the app uses, with no network access (ADR 0011). Panel and Divider give widgets their containers.

## Design

Page: [`docs/design/icon-panel-divider.html`](../../design/icon-panel-divider.html) · Picture: [`icon-panel-divider.png`](../../design/img/icon-panel-divider.png) · How to use them: [`docs/design/README.md`](../../design/README.md)

- **Icon:** 16px, or 20px at `lg`, always in the current text color.
- **Panel:** `surface` fill, `border-subtle` edge, 4px corners and no shadow. The header has a 16px, 600 weight title with room for an icon before it and actions at the end, and a line below it. The body has 12px padding, 16px when comfortable. Both parts are optional.
- **Divider:** 1px. Horizontal uses `border-subtle`; vertical uses `border`, because short lines need more contrast.

The pictures use Oriole's own icons. Their SVG files are in `packages/icons/svg/`; copy the shapes you need into the stories until ticket 19 makes them a package. The Button in the panel header is only an example of an action; build Panel without it.

## Acceptance criteria

- [ ] `Icon` takes `icon`, which is either icon data (`[tag, attributes][]` on a 24px grid) or a Solid component, and sizes both from the `--ptp-icon-size` tokens
- [ ] `filled` draws icon data as solid shapes with no stroke, for Tabler's filled icons
- [ ] Exports the `IconData`, `IconSource` and `BuiltInIcons` types, with doc comments. A type test shows that an icon written `as const`, with no import from Oriole, fits `IconData`
- [ ] Stories and tests show an icon from `lucide`, one from `@tabler/icons`' data, one from `@lucide/solid` and one of our own, side by side. Those packages are dev dependencies only
- [ ] Oriole lists no icon package as a dependency or peer dependency
- [ ] `OrioleProvider` accepts `icons`, which replaces built-in icons by name for its subtree; names left out keep the default, and nested providers change only what they set. Built-ins for now: `chevronRight`, `check` and `loader`, from `packages/icons/svg/`
- [ ] Changing the `icon` prop swaps the icon without leaving the old one behind
- [ ] Decorative icons are hidden from screen readers; labeled icons get an accessible name
- [ ] `Panel` (with header and body parts) and `Divider` (horizontal and vertical) with documented `--ori-*` variables
- [ ] Stories in both themes and densities; axe clean
- [ ] Data icons get a 2px stroke with round ends by default. Our own icons set `stroke-linecap` to `butt` in their attributes, and solid shapes set their own `fill`
- [ ] Looks like `docs/design/icon-panel-divider.html` in dark and light, compact and comfortable; any difference is explained in the PR
