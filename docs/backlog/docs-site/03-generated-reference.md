---
title: Docs site: generated props, parts and variables
labels: size:m,area:oriole,ready-for-agent
blocked_by: 02
milestone: 3
---

## Parent

Spec: Oriole docs site (docs/specs/2026-12-22-oriole-docs.md): {{spec:oriole-docs}}

## What to build

The reference half of a component page, generated from the code so it can't drift. Button is the first page to get it.

## Design

Page: [`docs/design/docs-site.html`](../../design/docs-site.html) · Picture: [`docs-site.png`](../../design/img/docs-site.png) · How to use them: [`docs/design/README.md`](../../design/README.md)

See Props, Parts and data attributes, and Component variables. Names, types and defaults are in Plex Mono, tables scroll sideways inside their own box, and inherited attributes are one line under the props table.

## Acceptance criteria

- [ ] Props table with name, type, default and description from TypeDoc JSON; inherited native attributes collapse to one line naming the element
- [ ] Parts and data attributes listed from the component's anatomy list
- [ ] `--ori-*` variables listed from the component's CSS with their default tokens
- [ ] The build fails if a page's component has no generated props, or a page names a story that doesn't exist
- [ ] Unit tests cover the TypeDoc parsing, including a component with parts
- [ ] Adding a page for another component is documented and takes one MDX file
