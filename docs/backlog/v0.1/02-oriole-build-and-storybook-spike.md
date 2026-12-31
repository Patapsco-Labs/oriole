---
title: Oriole build and Storybook spike
labels: size:l,area:oriole,ready-for-agent
blocked_by:
milestone: 1
---

## Parent

Spec: Oriole (docs/specs/2026-12-11-oriole.md): {{spec:oriole}}

## What to build

A first `@patapsco/oriole` package with a basic Button, built the way every Oriole component will be built, and a Storybook to develop it in. This settles the package layout before any other component is written.

`packages/tokens` and the TypeScript 6 setup this builds on are already in the repo.

## Design

Page: [`docs/design/button.html`](../../design/button.html) · Picture: [`button.png`](../../design/img/button.png) · How to use them: [`docs/design/README.md`](../../design/README.md)

Build only the first row of the page: the default and primary solid buttons at `md`, with hover, focus and disabled. Ticket 08 does the rest. Start `button.css` from the page's Button `<style>` block, which already follows ADR 0005.

The tokens this needs beyond `packages/tokens` today are in `docs/design/tokens.css`. Until tickets 03 and 04 land, load that file in Storybook only. Never import it from a package.

## Acceptance criteria

- [ ] Oriole builds with tsdown and the Solid plugin into: a `"solid"` export condition with uncompiled JSX, a precompiled browser build and a server build. If tsdown can't produce this, the exception and its reason are recorded in ADR 0001
- [ ] One entry point per component (`@patapsco/oriole/button`) plus a root export; ESM only; nothing reads `window` or `document` at import time
- [ ] Button's CSS is plain CSS built with Lightning CSS, inside `@layer oriole`, reading only semantic `--ptp-*` tokens; it ships as `button.css` and in `styles.css`; CSS files are marked as side effects
- [ ] `@patapsco/tokens` is a peer dependency
- [ ] Storybook (`storybook-solidjs-vite`) runs from the repo root and loads stories from every package, with toolbar switches for theme and density; telemetry is disabled in config and CI; the Chromatic and onboarding add-ons are not installed
- [ ] One Button story runs as a browser test with an axe check in both themes, as part of `pnpm test`
- [ ] A test renders Button to a string with the server build, without a DOM; it is set up so later components are covered as they are added
