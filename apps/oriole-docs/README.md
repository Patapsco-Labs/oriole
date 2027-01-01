# oriole-docs

The Oriole docs site: a private, client-side Vite + Solid 2 app built with
Oriole. This is the spike from issue #4 — one MDX page for Button that proves
the risky pieces work together; the full shell, sidebar and generated
reference land in later tickets.

## Build and serve

```sh
pnpm turbo run build --filter oriole-docs
python3 -m http.server 8000 --directory apps/oriole-docs/dist
```

Then open `http://localhost:8000/components/button/`.

The site also works under a subpath — point the server at a parent directory
and open the site under any prefix (e.g. `http://localhost:8000/oriole-docs/dist/`).
The build writes a plain static `dist/`: no redirects or server fallback are
needed. `base: './'` keeps asset URLs relative, `scripts/copy-page-shell.mjs`
copies the HTML shell to each page's address with depth-corrected paths, and
the router reads its mount point from the `data-site-root` marker on `#app`
([Vite's relative base](https://vite.dev/guide/build#relative-base),
[@mdx-js/rollup](https://mdxjs.com/packages/rollup/)).

Opening files directly from disk (`file://`) is not supported.

## What's here

- `src/pages/button.mdx` — the authored page. MDX compiles with `jsx: true`
  plus `remark-gfm`; Solid then compiles the JSX, so every Markdown-generated
  tag must be a component (authored JSX compiles directly). `src/site-kit/
  mdx-tags.ts` owns that map and `tests/mdx-tags.test.ts` fails if a tag is
  missing.
- `src/pages/button-example.tsx` — the real `Solid` story rendered through
  `composeStories`, no Storybook server. Only its Default button is wired to
  `args.onClick`, so the click counter lives in the example, not the story.
  The portable-story runtime and `storybook/test` make its chunk heavy
  (~600 kB before compression), so it is lazy: `vite.config.ts` fails the
  build when first-load JavaScript (entry plus static imports) exceeds
  60 kB gzipped, while the story chunk loads after the page renders behind a
  reserved slot. No published Oriole package changes.
- `dist/button-props.json` — TypeDoc JSON for `ButtonProps`, produced by the
  app's own TypeScript 6 (TypeDoc 0.28 crashes on TypeScript 7; ADR 0001).
  Only TypeDoc uses it; everything else stays on the repo's TypeScript 7.1.
- `public/favicon.svg` — a simple "O" glyph drawn for this app; the repo has
  no logo asset to reuse.
- `tests/site.test.ts` — the built-site seam: a plain `node:http` server over
  `dist/` plus Playwright Chromium, exercised at `/` and under `/preview/oriole/`.

## Differences from the design page

The spike takes the design's title, first example and props table but not its
layout (header, sidebar, "On this page" nav). The example renders the existing
`Solid` story — four buttons (Default, Primary, and both disabled) rather than
the design's Save changes/Cancel pair — and has a click-status line instead of
a copy button. The props table now covers Button's full prop layer (`intent`,
`variant`, `size`, the icon props, `iconOnly` and `loading`); the parts,
variables and keyboard tables come with the generated-reference tickets.
