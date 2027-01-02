---
title: OrioleProvider portal target and Tooltip
labels: size:m,area:oriole,ready-for-agent
blocked_by: 10 docs-site/07
milestone: 4
---

## Parent

Spec: Oriole (docs/specs/2026-12-11-oriole.md): {{spec:oriole}}

## What to build

The first overlay. Overlays render into a configurable portal target so they stay visible when a map container goes fullscreen, and they stack using the `--ptp-z-*` tokens.

## Design

Page: [`docs/design/tooltip.html`](../../design/tooltip.html) · Picture: [`tooltip.png`](../../design/img/tooltip.png) · How to use them: [`docs/design/README.md`](../../design/README.md)

- **Colors are inverted:** `tooltip` fill with `tooltip-text`, light on dark and dark on light.
- **Text** is 12px, wraps at 280px, and has 4px by 8px padding with an arrow.
- **A keyboard shortcut,** if there is one, follows the text in Plex Mono.

Start from the page's Tooltip `<style>` block. Portal targets have nothing to draw; use the page's tooltip in the fullscreen story.

## Acceptance criteria

- [ ] `OrioleProvider`, which already handles built-in icons, also sets the portal target for its subtree (the only way to set it); a nested provider changes only what it sets; default `document.body`
- [ ] Tooltip on Ark's Tooltip, rendering through the portal target, stacked with `--ptp-z-popover`
- [ ] A story puts a container into fullscreen and shows the tooltip still visible
- [ ] Unit test for the portal-target lookup; interaction tests; axe clean
- [ ] Optional `shortcut` shown after the text
- [ ] **Blocked inline styles:** with `style-src-attr 'none'`, the tooltip opens beside its trigger with its arrow in place. Ark positions both with inline styles
- [ ] **High contrast:** the tooltip has a visible edge with forced colors on, since its fill disappears
- [ ] **Right-to-left:** `start` and `end` placements swap sides, and the shortcut stays after the text
- [ ] The tooltip's text is the trigger's description, not its name, so an icon-only button keeps its own `aria-label`. A test checks both
- [ ] An open or closed tooltip never adds a scrollbar to the page
- [ ] Looks like `docs/design/tooltip.html` in dark and light, compact and comfortable; any difference is explained in the PR
- [ ] Tooltip and OrioleProvider have their docs pages
