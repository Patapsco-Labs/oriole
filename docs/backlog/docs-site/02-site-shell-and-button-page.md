---
title: Docs site shell and Button page
labels: size:l,area:oriole,ready-for-agent
blocked_by: 01 v0.1/09 v0.1/10 v0.1/14
milestone: 3
---

## Parent

Spec: Oriole docs site (docs/specs/2026-12-22-oriole-docs.md): {{spec:oriole-docs}}

## What to build

The site's layout and its first full page. A reader can find Button in the sidebar, read the guidance, try the examples in either theme and density, and copy the code.

## Design

Page: [`docs/design/docs-site.html`](../../design/docs-site.html) · Picture: [`docs-site.png`](../../design/img/docs-site.png) · How to use them: [`docs/design/README.md`](../../design/README.md)

- **Header:** product name, version, then the theme and density switches. It stays in view while scrolling.
- **Sidebar:** 232px, one Collapsible per category. The current page is marked with `surface-selected`.
- **Article:** at most 800px wide. Each example is a Panel with the live result on top and the code with a Copy button below.
- **On this page:** a 168px column on the right, hidden below 1000px.
- **Small screens:** below 680px the sidebar hides behind a menu button.

Everything on the page uses v0.1 components only.

## Acceptance criteria

- [ ] Collapsible sidebar grouped by component category, page header, and an "On this page" list, built with Oriole components
- [ ] Sidebar and page-to-page links, including ones written in Markdown, navigate without a full reload. Section links stay native.
- [ ] Theme and density switches in the header change the whole site; the choice survives a reload, and the site still works with browser storage blocked
- [ ] Button page: description, guidance, do and don't, examples from the Button stories, keyboard and accessibility notes
- [ ] Each example has its own `OrioleProvider` once that exists; until then, examples have no overlays
- [ ] Each example shows the code that runs, extracted from the story with a parser, highlighted at build time, with a copy button
- [ ] Getting started guide: install, stylesheets, theme and density; the site shows the Oriole version it describes
- [ ] Reusable code sits in the site kit folder, and lint fails if it imports page content
- [ ] Site tests run in CI against the built site, at the root and under a subpath: every page opens directly, no console errors, no requests to other hosts, no broken links, axe clean in dark and light
- [ ] CI keeps the built site as a downloadable artifact
- [ ] Looks like `docs/design/docs-site.html` in dark and light, compact and comfortable; any difference is explained in the PR
- [ ] Usable at 390px wide, with no sideways page scroll
