---
title: Button: intents, variants, sizes
labels: size:s,area:oriole,ready-for-agent
blocked_by: 02 03 04 09
milestone: 2
---

## Parent

Spec: Oriole (docs/specs/2026-12-11-oriole.md): {{spec:oriole}}

## What to build

Button supports the shared prop vocabulary, setting the pattern every later component follows.

## Design

Page: [`docs/design/button.html`](../../design/button.html) · Picture: [`button.png`](../../design/img/button.png) · How to use them: [`docs/design/README.md`](../../design/README.md)

- **Rows:** solid, outline and minimal, each with all five intents, then the same rows hovered, then large.
- **Default solid button:** `surface-raised` fill with a `border` edge. Intent buttons have no visible edge and use 600 weight instead of 500.
- **Outline and minimal:** no fill. The text is `<intent>-text`, and hover fills with `<intent>-subtle`.
- **Icons:** 16px, before or after the label, 6px apart. Icon-only buttons are square.
- **Loading:** the built-in `loader` icon spins before the label and the button blocks activation while staying focusable (`aria-disabled`, `aria-busy`). It stops spinning under reduced motion.
- **Focus:** a 2px `focus-ring` outline, 2px away.

Start from the page's Button `<style>` block.

## Acceptance criteria

- [ ] `intent` (none, primary, success, warning, danger), `variant` (solid, outline, minimal) and `size` (md, lg relative to density; default md)
- [ ] `disabled`, plus `class`, `style`, `ref` and other attributes passed to the root
- [ ] Creates Oriole's internal `useOrioleProps` helper (see the spec's "One internal props helper") with its first three jobs: attribute pass-through, `data-intent`/`data-variant`/`data-size`, and defaults (`size` md). Button is built on it; the helper is not exported
- [ ] Unit tests for the helper, including that a changed prop updates the rendered attributes (reactivity is kept)
- [ ] Documented `--ori-button-*` component variables defaulting to semantic tokens
- [ ] Stories for every intent × variant × size, in both themes and densities; axe clean; minimum 24px target at compact
- [ ] Icon before or after the label; `iconOnly` makes a square button and its type requires `aria-label`
- [ ] `loading` sets `aria-disabled` and `aria-busy`, keeps the button in the tab order and blocks pending activation (including form submission); it shows the built-in `loader` icon, which `OrioleProvider` can replace
- [ ] Looks like `docs/design/button.html` in dark and light, compact and comfortable; any difference is explained in the PR
