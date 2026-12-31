---
title: Switch: the first Ark component and the prop/parts pattern
labels: size:m,area:oriole,ready-for-agent
blocked_by: 08
milestone: 2
---

## Parent

Spec: Oriole (docs/specs/2026-12-11-oriole.md): {{spec:oriole}}

## What to build

Switch is built on Ark UI and establishes how every Ark-based component works: a prop layer built from a parts layer, value-first callbacks, and controlled or uncontrolled use.

## Design

Page: [`docs/design/switch.html`](../../design/switch.html) · Picture: [`switch.png`](../../design/img/switch.png) · How to use them: [`docs/design/README.md`](../../design/README.md)

- **Track** (Ark's `control`): 28 by 16px in both densities. Off is an `input` fill with a `border-strong` edge; on is `primary-solid`.
- **Thumb:** 10px, `text-muted` when off and `primary-on-solid` when on. It slides over 100ms.
- **The whole row is the target,** at least 24px tall, with the label 8px after the track.
- **Focus** goes on the track through `data-focus-visible`. **Invalid** turns the track's edge `danger-solid`.

Start from the page's Switch `<style>` block. The page leaves out Ark's hidden input.

## Acceptance criteria

- [ ] Parts layer re-exports Ark's Switch parts styled through `data-scope`/`data-part`; the prop layer is built from it
- [ ] `checked`, `defaultChecked`, `onCheckedChange(checked, details)`, `disabled`, `invalid`, `required`; works controlled and uncontrolled
- [ ] Follows ADR 0004 rules (no `classList`, no `use:`, `solid-js/web` only through the internal module)
- [ ] Styling-contract check: a test (no browser) fails if any `[data-scope][data-part]` pair in Oriole's CSS is not in an anatomy list (Ark's Switch anatomy for now); a fixture with a misspelled part proves it fails
- [ ] Interaction tests cover both modes and the callback signature; one keyboard smoke test; axe clean in both themes
- [ ] Adds value-first callback wrapping to `useOrioleProps` (`callbacks: { onCheckedChange: "checked" }`), with unit tests; Switch is built on the helper
- [ ] Oriole README explains how later components use `useOrioleProps`; components use the helper, never a copied pattern
- [ ] Looks like `docs/design/switch.html` in dark and light, compact and comfortable; any difference is explained in the PR
