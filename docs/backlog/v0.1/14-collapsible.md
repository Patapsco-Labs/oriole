---
title: Collapsible
labels: size:s,area:oriole,ready-for-agent
blocked_by: 10
milestone: 2
---

## Parent

Spec: Oriole (docs/specs/2026-12-11-oriole.md): {{spec:oriole}}

## What to build

Collapsible groups for the docs sidebar and LayerList groups.

## Design

Page: [`docs/design/collapsible.html`](../../design/collapsible.html) · Picture: [`collapsible.png`](../../design/img/collapsible.png) · How to use them: [`docs/design/README.md`](../../design/README.md)

- **Trigger:** a full-width row, one control height tall, with 600 weight text. The chevron comes first and turns 90 degrees when open.
- **Content** lines up with the trigger's text, 32px in.
- **Focus** ring sits inside the row, so stacked groups don't cover it.

`docs/design/docs-site.html` shows it in use as sidebar groups. Start from the page's Collapsible `<style>` block.

## Acceptance criteria

- [ ] Collapsible on Ark's Collapsible; `open`, `defaultOpen`, `onOpenChange(open)`
- [ ] The chevron is the built-in `chevronRight` icon
- [ ] Motion uses the motion tokens and is off under reduced motion
- [ ] Stories, interaction tests, axe clean
- [ ] Looks like `docs/design/collapsible.html` in dark and light, compact and comfortable; any difference is explained in the PR
