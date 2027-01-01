---
title: Docs site spike: MDX and stories in a Solid app
labels: size:m,area:oriole,ready-for-agent
blocked_by: v0.1/02
milestone: 1
---

## Parent

Spec: Oriole docs site (docs/specs/2026-12-22-oriole-docs.md): {{spec:oriole-docs}}

## What to build

The smallest `oriole-docs` app that proves the risky parts work together: one MDX page that shows a real Button story, built to static files that open at a direct address.

## Design

Page: [`docs/design/docs-site.html`](../../design/docs-site.html) · Picture: [`docs-site.png`](../../design/img/docs-site.png) · How to use them: [`docs/design/README.md`](../../design/README.md)

The spike doesn't need the layout. Use the page's title, first example and props table as its content, so ticket 02 can build on it.

## Acceptance criteria

- [ ] Private app `apps/oriole-docs` on Vite, Solid 2 and Solid Router 2
- [ ] An MDX page renders headings, links, lists, code and a table, using a tag map that covers every HTML tag MDX can produce; a test fails if a tag is missing
- [ ] A Button story renders on that page through the Storybook Solid adapter's `composeStories`, with no Storybook running, and its click handler works
- [ ] TypeDoc produces JSON for Button's props, using a TypeScript 6 dev dependency that belongs to the docs app and nothing else; the rest of the repo stays on 7.1
- [ ] After the build, the page opens and refreshes at its direct address on a plain static server, both at the root and under a subpath
- [ ] If `composeStories` or MDX can't be made to work, stop and record why in the PR, with plain TSX pages as the proposed fallback
