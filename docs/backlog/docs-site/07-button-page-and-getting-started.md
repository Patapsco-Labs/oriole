---
title: Docs site: finished Button page and getting started
labels: size:s,area:oriole,ready-for-agent
blocked_by: 03 06
milestone: 3
---

## Parent

Spec: Oriole docs site (docs/specs/2026-12-22-oriole-docs.md): {{spec:oriole-docs}}

## What to build

The first complete pages, using the site shell, the live examples and the generated reference. The Button page is the pattern every later component page copies.

## Design

Page: [`docs/design/docs-site.html`](../../design/docs-site.html) · Picture: [`docs-site.png`](../../design/img/docs-site.png) · How to use them: [`docs/design/README.md`](../../design/README.md)

## Acceptance criteria

**Button page**

- [ ] In the spec's order: description, first example, when to use it, do and don't, more examples, props, parts and data attributes, component variables, keyboard and accessibility
- [ ] Examples for variants, intents, sizes, icons, icon-only and loading
- [ ] The accessibility notes cover what Oriole handles and what is left to the app: icon-only buttons need a name, `loading` keeps focus while `disabled` removes it, and color never carries the meaning alone

**Getting started**

- [ ] **Install:** packages, peer dependencies, which stylesheets to import, fonts, and a first component. It says Oriole is on npm's `next` tag, and why
- [ ] **Theme and density:** setting them for a whole app and for one area, and making your own colors by overriding tokens
- [ ] **Server rendering:** the uncompiled and precompiled builds, and that server and client must use the same one
- [ ] A test follows the Install page's steps in an empty app, using packed copies of the packages, and a Button renders with its styles

**Pattern for later pages**

- [ ] The docs app's README has a short checklist for adding a component page, and a template MDX file
- [ ] The build lists public components that have no page yet. Ticket 04 turns that into a failure
- [ ] Every code sample on these pages type-checks
