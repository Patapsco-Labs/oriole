# oriole-docs

The Oriole docs site: a private, client-side Vite + Solid 2 app built with
Oriole. Discovered MDX pages render inside a shell with a fixed header,
collapsible page sidebar, "On this page" column, and theme/density switches.

## Develop

From the repo root, `pnpm docs:dev` builds the workspace dependencies and
starts Vite at `http://localhost:5173` — nested routes like
`/components/button/` work directly, and editing a page's frontmatter or
body reloads the site. (`pnpm --filter oriole-docs dev` runs Vite alone, for
when the dependencies are already built.)

## Build and serve

```sh
pnpm turbo run build --filter oriole-docs
python3 -m http.server 8000 --directory apps/oriole-docs/dist
```

Then open `http://localhost:8000/components/button/`.

The site also works under a subpath — point the server at a parent directory
and open the site under any prefix (e.g. `http://localhost:8000/oriole-docs/dist/`).
The build writes a plain static `dist/`: no redirects or server fallback are
needed for normal pages. `base: './'` keeps asset URLs relative, the
`docsPages` Vite plugin (`src/site-kit/pages-plugin.ts`) copies the HTML
shell to each discovered page's address with depth-corrected paths and
writes a standalone `404.html`, and the router reads its mount point from
the `data-site-root` marker on `#app`
([Vite's relative base](https://vite.dev/guide/build#relative-base),
[@mdx-js/rollup](https://mdxjs.com/packages/rollup/)).

The `404.html` is GitHub Pages' error document: GitHub serves it for any
unknown path, and it fixes its own links up for the configured host. A
generic static server only shows that HTML for arbitrary unknown routes if
it is explicitly configured to use it as its custom error document — without
that the in-app catch-all still covers any path the shell itself is served
at.

Opening files directly from disk (`file://`) is not supported.

## What's here

- `src/pages/**/*.mdx` — the authored pages, each with `title`, `category`
  and `order` frontmatter. `readPages` (`src/site-kit/page-files.ts`)
  discovers them into the page list that drives routes, shell copies and the
  sidebar; adding a page is adding one file. MDX compiles with `jsx: true`
  plus `remark-gfm`; Solid then compiles the JSX, so every Markdown-generated
  tag must be a component (authored JSX compiles directly). `src/site-kit/
  mdx-tags.ts` owns that map and `tests/mdx-tags.test.ts` fails if a tag is
  missing. Cross-page links are authored root-relative (`/components/button/`)
  — the tag map rewrites them under the deploy mount — while links to a
  section on the same page stay fragment-only (`#props`).
- `src/site-kit/` — the page-agnostic site machinery (linted to keep it that
  way): `site-router.tsx` mounts the router from a `SiteDefinition`,
  `site-layout.tsx` is the persistent frame (header, sidebar, menu
  disclosure, section nav, title and heading focus), `encoded-links.ts`
  claims `link` anchors under encoded mounts the router's own click claim
  can't match, `headings.ts` gives article headings stable ids,
  `preferences.ts` persists theme/density with
  a pre-paint bootstrap injected by the plugin, and `pages-plugin.ts` is the
  build half (frontmatter strip, `virtual:docs-pages`, shell copies,
  `404.html`, dev-server wiring). `src/site.ts` is the one app file that
  glues pages into a `SiteDefinition`. The document scrolls normally under
  the sticky header while the sidebar and section column are sticky panes
  that scroll themselves only when taller than the viewport, so the
  router's window scroll restoration, native anchors, printing and keyboard
  paging all behave like a document.
- `src/pages/button-example.tsx` — the real `Solid` story rendered through
  `composeStories`, no Storybook server. Only its Default button is wired to
  `args.onClick`, so the click counter lives in the example, not the story.
  The portable-story runtime and `storybook/test` make its chunk heavy
  (~600 kB before compression), so it is lazy — as is every page: each MDX
  file is its own chunk behind a Solid `lazy()` route, so only the visited
  page downloads while the shell holds the previous article during the
  transition. `vite.config.ts` fails the build when any page's first-load
  JavaScript — the entries plus that page chunk's static imports — exceeds
  80 kB gzipped; the story chunk still loads after the page renders behind a
  reserved slot.
- `virtual:docs-reference/<Component>` — the generated component reference.
  A component page imports `Reference` from e.g. `virtual:docs-reference/Button`
  and renders `<Reference />`; the plugin (`src/site-kit/reference-plugin.ts`)
  embeds the data at build time: props and usage rules from a TypeDoc
  serialization of `<Component>Props` (`src/site-kit/reference-props.ts`,
  configured by `typedoc.json`/`typedoc.tsconfig.json` — the app's own
  TypeScript 6, since TypeDoc 0.28 crashes on TypeScript 7; ADR 0001), parts
  and data attributes from the anatomy's `parts` and `partDataAttributes`,
  and component variables from the `var(--ori-*)` fallbacks in the component
  CSS annotated `/* @description */` (`src/site-kit/reference-styles.ts`).
  `reference-sources.ts` is the one Oriole-specific file — it names the
  components, native tags and source paths while `src/site-kit/` stays
  page-agnostic. The build fails, naming the component and member, when a
  props interface is absent, a prop or variable lacks a description, or a
  conditional-prop union has no `@remarks` rule.
- `public/favicon.svg` — Oriole's brand mark, shared by the header and the
  browser tab (the header renders the same deployed asset).
- `tests/site.test.ts` — the built-site seam: a plain `node:http` server over
  `dist/` plus Playwright Chromium, exercised at `/`, `/preview/oriole/` and
  an encoded mount, across widths and both themes.

## Differences from the design page

The example renders the existing `Solid` story — four buttons (Default,
Primary, and both disabled) rather than the design's Save changes/Cancel
pair — and has a click-status line instead of a copy button. The reference
tables are generated rather than handwritten, so Button and Collapsible get
their props, parts/data-attribute and component-variable sections from the
source itself instead of the design's static markup.
