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

Theme and density switch with `data-ptp-theme` (`dark`, `light`) and `data-ptp-density` (`compact`, `comfortable`) on any element. Defaults are dark and compact.

`Icon` draws an icon from any set: icon data (`[tag, attributes][]` on a 24px grid, the format Lucide and Tabler publish) or a Solid component (such as `@lucide/solid`'s — a single root svg with an intrinsic `viewBox` drawing in `currentColor`). Oriole itself depends on no icon package. An icon with no label is hidden from screen readers; add `aria-label` or `aria-labelledby` to expose it as an image. `filled` draws icon data as solid shapes, for sets such as Tabler's filled icons.

```tsx
import { Icon } from '@patapsco/oriole'
import { OrioleProvider } from '@patapsco/oriole/provider'
import { Search } from '@lucide/solid'

<Icon icon={[['path', { d: 'M3 4H21L14 13V20L10 18V13Z' }]]} aria-label="Filter" />
<Icon icon={Search} size="lg" />
<Icon icon={tablerStar} filled aria-label="Favorite" />

// Replace the built-in icons Oriole's own components draw for a subtree.
// Names left out keep their default.
<OrioleProvider icons={{ check: myCheck }}>
  <App />
</OrioleProvider>
```

`Button` runs an action with a native `<button>` (it defaults `type` to `"button"`). `intent` (`none`, `primary`, `success`, `warning`, `danger`; default `none`), `variant` (`solid`, `outline`, `minimal`; default `solid`) and `size` (`md`, `lg`; default `md`) pick its treatment — `lg` is one step larger in the current density (30px compact, 40px comfortable, vs `md`'s 24px and 30px).

`startIcon` and `endIcon` take an `IconSource` for a decorative icon before or after the label; `iconOnly` makes a square icon-only button and requires `aria-label`.

`loading` sets `aria-disabled` and `aria-busy` without taking the button out of the tab order. It blocks activation while pending, including implicit form submission, and shows the built-in `loader`, which `OrioleProvider` can replace. Use `disabled` for native disabled behavior instead.

```tsx
<Button intent="danger" variant="outline">Delete layer</Button>
<Button startIcon={Plus}>New layer</Button>
<Button iconOnly aria-label="Refresh" startIcon={RefreshCw} />
<Button loading>Saving</Button>
```

`Panel` groups related content; `Panel.Header` and `Panel.Body` are optional. `Divider` separates content horizontally, or vertically inside a flex row.

## Exports

| Import                         | What it is                                        |
| ------------------------------ | ------------------------------------------------- |
| `@patapsco/oriole`             | Every component                                   |
| `@patapsco/oriole/button`      | Button only                                       |
| `@patapsco/oriole/divider`     | Divider only                                      |
| `@patapsco/oriole/icon`        | Icon only                                         |
| `@patapsco/oriole/panel`       | Panel only                                        |
| `@patapsco/oriole/provider`    | OrioleProvider and its props                      |
| `@patapsco/oriole/styles.css`  | All component styles                              |
| `@patapsco/oriole/button.css`  | Button styles, including the icon styling it uses |
| `@patapsco/oriole/divider.css` | Divider styles only                               |
| `@patapsco/oriole/icon.css`    | Icon styles only                                  |
| `@patapsco/oriole/panel.css`   | Panel styles only                                 |

JavaScript entries offer uncompiled JSX (`solid`), a precompiled browser build (`browser`), and a server build (`worker` and `node`). CSS is plain CSS in `@layer oriole`, targeted at `data-scope`/`data-part` — it is imported explicitly and never injected at runtime.

## Component variables

Each component exposes the documented `--ori-*` tuning hooks, each defaulting to a semantic token:

- `--ori-button-gap` — gap between children (default `calc(var(--ptp-space) * 1.5)`)
- `--ori-button-height` — control height (default `--ptp-control-height-md`, `--ptp-control-height-lg` at `size="lg"`)
- `--ori-button-padding-x` — horizontal padding (default `calc(var(--ptp-space) * 2.5)`, `--ptp-space-4` at `size="lg"`)
- `--ori-button-radius` — corner radius (default `--ptp-radius`)
- `--ori-icon-size` — icon width and height (default `--ptp-icon-size`, or `--ptp-icon-size-lg` at `size="lg"`)
- `--ori-panel-background` — panel fill (default `--ptp-color-surface`)
- `--ori-panel-radius` — panel corner radius (default `--ptp-radius`)
- `--ori-panel-padding` — body padding (default `--ptp-space-3`, `--ptp-space-4` at comfortable density)
- `--ori-divider-color` — line color (default `--ptp-color-border-subtle`, `--ptp-color-border` when vertical)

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
