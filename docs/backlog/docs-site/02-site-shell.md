---
title: Docs site: layout, sidebar and navigation
labels: size:m,area:oriole,ready-for-agent
blocked_by: 01 v0.1/09 v0.1/10 v0.1/14
milestone: 3
---

## Parent

Spec: Oriole docs site (docs/specs/2026-12-22-oriole-docs.md): {{spec:oriole-docs}}

## What to build

The frame every docs page sits in. Today the site is one plain Button page. After this, a reader can move between pages from the sidebar, switch theme and density, and open any page by its address.

Keep the current Button page as it is, and add one short Install page so there is something to navigate to. Live examples with code are ticket 06, generated tables are ticket 03, and the finished pages are ticket 07.

## Design

Page: [`docs/design/docs-site.html`](../../design/docs-site.html) · Picture: [`docs-site.png`](../../design/img/docs-site.png) · How to use them: [`docs/design/README.md`](../../design/README.md)

- **Header:** product name, version, then the Light and Comfortable switches. It stays in view while scrolling.
- **Sidebar:** 232px, one Collapsible per category. The current page is marked with `surface-selected`.
- **Article:** at most 800px wide.
- **On this page:** a 168px column on the right, hidden below 1000px.
- **Small screens:** below 680px the sidebar hides behind a menu button.

Build it with Oriole's own components: Button, Switch, Collapsible and Divider.

## Acceptance criteria

**Pages**

- [ ] One list of pages drives the routes, the sidebar, the copied HTML shells and the site tests. Adding a page means adding one MDX file with its title, category and order; nothing else needs editing
- [ ] The sidebar shows only pages that exist, and the group holding the current page is open
- [ ] The “On this page” list comes from the page's headings, and every heading has a stable `id`
- [ ] An unknown address shows a “Page not found” page with a link home. The build also writes it as `404.html`, which GitHub Pages serves

**Navigation**

- [ ] Sidebar and page-to-page links, including ones written in Markdown, change page without a full reload. The router has `explicitLinks` on, so these need the `link` attribute; the `a` in the tag map adds it to links inside the site. Section links stay native
- [ ] Changing page updates the document title, scrolls to the top and moves focus to the page's heading. Going back restores the scroll position
- [ ] A “Skip to content” link comes first in the tab order, and the current page has `aria-current="page"`
- [ ] With forced colors on, the current page is still marked, since its background disappears
- [ ] Below 680px the menu button opens and closes the sidebar, reports `aria-expanded`, closes on Escape and after choosing a page, and returns focus sensibly

**Theme and density**

- [ ] The switches change the whole site. The choice survives a reload, and the site still works when browser storage is blocked
- [ ] A reader who chose Light never sees a flash of dark while the page loads

**Build and tests**

- [ ] The header shows the version from `packages/oriole/package.json`
- [ ] Site kit code stays in `src/site-kit/`, and lint fails if it imports page content
- [ ] The first-load JavaScript budget goes from 60 kB to 80 kB gzipped. Oriole's own components bring it to about 65 kB (measured 2027-01-01). Live examples stay out of the first load
- [ ] Site tests take their pages from the page list and run at the root, under a subpath, and under a folder with a space in its name. Each page opens directly, logs no errors, makes no requests to other hosts, has no broken links, and passes axe in dark and light at full width and 390px
- [ ] No page scrolls sideways at 390px
- [ ] CI keeps the built site as a downloadable artifact
- [ ] `pnpm docs:dev` at the root builds what the site needs and starts it with live reload; the README says so
- [ ] Looks like the design page in dark and light, compact and comfortable; any difference is explained in the PR
