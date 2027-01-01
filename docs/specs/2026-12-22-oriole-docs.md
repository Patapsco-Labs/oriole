<!-- To file: gh issue create --title "Spec: Oriole docs site" --label "area:oriole,ready-for-agent" --body-file docs/specs/2026-12-22-oriole-docs.md -->

# Spec: Oriole docs site

Status: Approved 2026-12-22, amended 2026-12-30 (Oriole has its own repository; ADR 0008) and 2026-12-31 (Solid 2 and TypeScript 7.1; ADRs 0001 and 0010). Decisions come from a grilling session. Replaces the docs site section of the Oriole spec (2026-12-11) and v0.1 backlog ticket 15. ADRs: 0001, 0002, 0005, 0010. Reference: the OVHcloud Design System docs (https://ovh.github.io/design-system/latest/), a custom Vite app on Ark UI with a similar design.

## Problem Statement

A developer evaluating or using Oriole needs to see each component, copy a working example, and look up its props, parts, component variables and keyboard behavior. Storybook serves maintainers, not readers: it has no written guidance and is organized around component states. Many of Oriole's users also work on networks with no internet access, so docs that exist only on a public website don't reach them. Hand-written reference tables would drift from the code.

## Solution

A static docs site for Oriole, built with Oriole. Each component has one page: hand-written guidance, live examples taken from its stories, and reference tables generated from the code. The same site covers `@patapsco/tokens`. It is hosted publicly for the latest release, attached to every release as a zip that runs on any static file server, and also published as plain Markdown for coding agents.

Raven gets its own docs site later, in its own repository. This spec keeps the reusable parts separate so that site can share them, but doesn't build it.

## User Stories

1. As an app developer, I want one page per component, so that everything about it is in one place.
2. As an app developer, I want a collapsible sidebar grouped by component category, so that I can find a component without knowing its exact name.
3. As an app developer, I want live examples on the page, so that I can try a component before installing it.
4. As an app developer, I want the code beside each example with a copy button, so that I can paste a working starting point.
5. As an app developer, I want the code shown to be the code that runs, so that examples are never wrong.
6. As an app developer, I want a props table with types, defaults and descriptions, so that I don't have to read the source.
7. As an app developer, I want the props table to show Oriole's own props and link to the native element's attributes, so that it isn't buried in inherited ones.
8. As an app developer, I want each component's parts and data attributes listed, so that I can use the parts layer and style against the styling contract.
9. As an app developer, I want each component's variables listed with their default tokens, so that I can tune a component without overriding its selectors.
10. As an app developer, I want guidance on when to use a component and when not to, so that I choose the right one.
11. As an app developer, I want keyboard and accessibility notes on every page, so that I know what is handled and what is left to me.
12. As an app developer, I want to switch theme and density from any page, so that I can see every example in each.
13. As an app developer, I want my theme and density choice remembered, so that I don't reset it on each visit.
14. As an app developer, I want menus and tooltips in examples to follow the chosen theme, so that examples look as they would in my app.
15. As an app developer, I want links to a page or section to work when opened directly or refreshed, so that I can share them.
16. As an app developer, I want an "On this page" list, so that I can jump to a section of a long page.
17. As an app developer, I want a getting started guide covering install, stylesheets, theme and density, so that I can render my first component quickly.
18. As an app developer, I want a token reference with names, values and previews in both themes, so that I can use tokens in my own CSS.
19. As an app developer, I want to see which Oriole version the docs describe, so that I know whether they match my install.
20. As a developer on an air-gapped network, I want a docs zip attached to each release, so that I can carry in the docs for the version I run.
21. As an operations admin, I want the unzipped site to work on any static file server, at any path, without redirect rules, so that hosting it takes no special setup.
22. As a security reviewer, I want the site to make no requests to other hosts, so that I can approve it for a closed network.
23. As a reader who uses a keyboard or screen reader, I want the site itself to be accessible, so that I can use the docs.
24. As a coding agent, I want each page as plain Markdown with an index, so that I can read accurate API details without running a browser.
25. As a Patapsco maintainer, I want the build to fail when a component has no docs page, so that nothing ships undocumented.
26. As a Patapsco maintainer, I want adding a page to mean writing one MDX file, so that docs keep up with components.
27. As a Patapsco maintainer, I want the hosted site to update only on release, so that it never documents unreleased props.
28. As a Patapsco maintainer, I want the reusable site code kept apart from Oriole's content, so that Raven's site can reuse it.

## Implementation Decisions

**Sites**

- One docs site per product. This spec builds Oriole's, a private app named `oriole-docs`. Raven's site is a separate app, defined by Raven's own spec.
- Oriole's site holds the full token reference. Raven's will document only the tokens it uses, such as data colors, generated from the same token source.

**Site kit**

- The reusable parts live in one folder inside the app: page layout, sidebar, example frame, MDX tag map, reference tables, build plugins and site tests.
- The site kit must not import page content or anything that names an Oriole component's docs. It may use Oriole components to draw itself. Lint enforces this.
- It takes its content as input: site title, sidebar groups, pages and stories. How it is shared across repositories is decided when Raven's site starts, not before.

**App**

- A client-side Vite and Solid app. No prerendering or server rendering.
- Solid 2 with **Solid Router 2**.
- v0.1 uses only v0.1 Oriole components. Collapsible makes the sidebar groups. There are no tabs: each component is one scrolling page.

**Deep links**

- After the Vite build, a small step copies the app's empty HTML shell into a folder for every page (`components/button/index.html`), so static servers find a file at each address.
- Asset URLs are relative and corrected for each copy's depth. The router works out its base path at runtime. One build must work at a domain root, at `/oriole/`, or at any other path.
- No `<base>` element: it would break in-page section links.
- Internal links end in a slash, so servers don't have to redirect.
- Opening files directly from disk is not supported. The zip's README gives a one-line command to serve it.

**Page content**

- Each component has one MDX file with a description, when to use it, do and don't, examples, and keyboard and accessibility notes. Everything else is generated.
- Page order: description, first example, usage guidance, more examples, props, parts and data attributes, component variables, keyboard and accessibility.
- MDX compiles to JSX with `@mdx-js/rollup` and is then compiled by the Solid plugin. Tested on 2026-12-31 with Solid 2.0.6, Vite 8 and MDX 3: this works, with a story rendered inside the page, but only when **every HTML tag MDX can produce is mapped to a component**. Overriding just one tag fails with "Comp is not a function", because MDX leaves the others as strings, which Solid can't call. The site kit owns that full map. Don't use the `solid-jsx` package, which was last published in 2023. Tables need `remark-gfm`.

**Examples**

- Examples come from stories, rendered with the Storybook Solid adapter's portable stories (`composeStories`), with no Storybook running.
- Examples render directly in the page, not in iframes. Theme and density are attributes that work on any element, so isolation isn't needed.
- Each example sits in its own `OrioleProvider` whose portal target is inside the example, so overlays keep its theme.
- Examples that need a whole window, such as AppShell and fullscreen, open as standalone pages. None exist in v0.1.
- Example code is extracted from the story's source with a real parser and highlighted at build time, so no highlighter ships to the browser.
- Theme and density switches in the page header apply to the whole site, examples included. The choice is saved in the browser, and the site still works when storage is unavailable.

**Generated reference**

- **Props:** TypeDoc JSON from the component's types and doc comments. Inherited native attributes collapse to one line with the element's name.
- **TypeScript version:** TypeDoc 0.28 supports TypeScript up to 6.0 and crashes on 7 (tested 2026-12-31). The repo uses TypeScript 7.1, so the docs app has its own TypeScript 6 dev dependency that only TypeDoc uses (ADR 0001). Checked on a Solid 2 component that type-checks with 7.1.
- **Parts and data attributes:** from the component's anatomy list.
- **Component variables:** `--ori-*` names and defaults from the component's CSS.
- **Tokens:** from the token package's source, showing both themes.

**Markdown for agents**

- The build writes `llms.txt` (an index), one Markdown file per page, and `llms-full.txt`, from the same MDX, stories and generated data as the pages. Nothing is scraped from rendered HTML. Links are relative, so they work in the zip.

**Release and hosting**

- Each Oriole release attaches `oriole-docs-<version>.zip`. The zips are the version archive, so there is no version picker before 1.0.
- The hosted site is GitHub Pages at `/oriole/`. It shows only the latest release, built from that release's docs zip.
- Deployment runs only on release. CI also builds the site on every PR and keeps it as a downloadable artifact.

## Testing Decisions

- **The seam is the built site.** Tests run against the build output on a plain static server, as a user would host it. Component behavior is already covered by stories and is not retested.
- **Site tests (Playwright, Chromium)** visit every page by its direct address and check that it renders without console errors, requests nothing from another host, has no broken internal or section links, and passes axe in dark and light.
- The same tests run with the site served from a subpath, which catches absolute URLs.
- **Interaction smoke tests:** the theme switch changes an example, a menu opened inside an example follows that theme, and the copy button copies the code shown.
- **Build checks:** the build fails if an Oriole component has no page, a page names a story that doesn't exist, or a component has no generated props.
- **Unit tests (Vitest)** only for the build steps with logic: story code extraction, TypeDoc parsing, and path correction by depth.
- Prior art: Oriole's story tests set the pattern for browser tests in this repo.

## Out of Scope

- Raven's docs site and its page types: engine API, layer specs, and live maps with an offline basemap.
- Search. It follows once Oriole has TextInput and Dialog in v0.2. The Markdown output already gives it something to index.
- Tabs, an editable sandbox, a theme generator and an MCP server.
- A version picker or hosted copies of old versions.
- Prerendering, and with it reliable search engine indexing.
- A custom domain.

## Further Notes

- Oriole's promise to render on a server (its story 29) is not exercised by this site, so v0.1 ticket 02 gains its own server-render check.
- Once this site exists, a new component's definition of done includes its docs page.
- OVH's source is Apache-2.0. It is a reference for approach; copying code would mean keeping its license notice.
