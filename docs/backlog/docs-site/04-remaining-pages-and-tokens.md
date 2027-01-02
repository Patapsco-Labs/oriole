---
title: Docs pages for the first components and the token reference
labels: size:m,area:oriole,ready-for-agent
blocked_by: 07 v0.1/11 v0.1/13 v0.1/14
milestone: 5
---

## Parent

Spec: Oriole docs site (docs/specs/2026-12-22-oriole-docs.md): {{spec:oriole-docs}}

## What to build

Pages for the components built before the site existed, and for the tokens, so the site covers the whole first release. Button, Slider, Tooltip, OrioleProvider and Menu already have theirs.

## Design

Page layout: [`docs-site.html`](../../design/docs-site.html). Token reference: [`tokens.html`](../../design/tokens.html). Each component's own page in [`docs/design`](../../design/README.md) shows which examples its docs page should have: one for every captioned group.

## Acceptance criteria

- [ ] Pages for Icon, Panel, Divider, Switch and Collapsible, each with guidance, examples, generated reference, and keyboard and accessibility notes
- [ ] An Icons guide: using Lucide, Tabler, `@patapsco/icons` or your own SVGs; replacing the built-in icons; and publishing your own set, with a complete small example package (ADR 0011)
- [ ] Token reference generated from the token source: names, values and previews in both themes
- [ ] The build fails if an exported Oriole component has no page
