# @patapsco/oriole

SolidJS components for dense, data-heavy desktop apps. Built on [Ark UI v6](https://ark-ui.com) (pinned while it is a prerelease) and Solid 2. Published under the `next` tag until Ark v6 is stable.

Status: early development. Nothing is on npm yet.

## Install and use

```sh
pnpm add @patapsco/oriole@next solid-js @solidjs/web @patapsco/tokens
```

```tsx
import '@patapsco/tokens/tokens.css' // semantic tokens, once per app
import '@patapsco/oriole/styles.css' // every component's styles
// or per component: import '@patapsco/oriole/button.css'
import { Button } from '@patapsco/oriole'
// or per component: import { Button } from '@patapsco/oriole/button'

export const App = () => <Button intent="primary">Save changes</Button>
```

**Note:** the Button spike uses semantic tokens that are not all in the tokens package yet. Storybook previews the final values; full consumer styling depends on the follow-up token work (see `docs/backlog/v0.1/`).

Theme and density switch with `data-ptp-theme` (`dark`, `light`) and `data-ptp-density` (`compact`, `comfortable`) on any element. Defaults are dark and compact.

## Exports

| Import                        | What it is           |
| ----------------------------- | -------------------- |
| `@patapsco/oriole`            | Every component      |
| `@patapsco/oriole/button`     | Button only          |
| `@patapsco/oriole/styles.css` | All component styles |
| `@patapsco/oriole/button.css` | Button styles only   |

JavaScript entries offer uncompiled JSX (`solid`), a precompiled browser build (`browser`), and a server build (`worker` and `node`). CSS is plain CSS in `@layer oriole`, targeted at `data-scope`/`data-part` — it is imported explicitly and never injected at runtime.

## Component variables

Button exposes the documented `--ori-*` tuning hooks, each defaulting to a semantic token:

- `--ori-button-gap` — gap between children
- `--ori-button-height` — control height (default `--ptp-control-height-md`)
- `--ori-button-padding-x` — horizontal padding
- `--ori-button-radius` — corner radius

## Requirements

- `solid-js` and `@solidjs/web` `^2.0.6` (peer dependencies)
- `@patapsco/tokens` (peer dependency; provides the `--ptp-*` semantic tokens)
- `@ark-ui/solid` `6.0.0-next.1` (pinned exact, per ADR 0010)

## Development

From the repository root:

```sh
pnpm turbo run build --filter @patapsco/oriole   # tokens + oriole dist (styles.css feeds the preview)
pnpm test:stories                      # stories as browser tests: Playwright chromium, firefox, webkit
pnpm turbo run test --filter @patapsco/oriole   # package tests, builds first
pnpm storybook                         # Storybook on http://localhost:6006 (blocking dev server)
```

The preview ships the built CSS, so after editing component styles run `pnpm turbo run build --filter @patapsco/oriole` again to refresh it.

New components get a folder under `src/` and must be registered for the JavaScript builds, the CSS build and the package exports — the packaging tests enforce it.

First browser-test run needs `pnpm exec playwright install chromium firefox webkit`.

Upstream: [Storybook](https://storybook.js.org) with [`storybook-solidjs-vite`](https://github.com/solidjs-community/storybook), [Vitest browser mode](https://vitest.dev/guide/browser/), [Ark UI](https://ark-ui.com), [SolidJS](https://www.solidjs.com).
