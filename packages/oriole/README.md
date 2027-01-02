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

`Switch` turns a setting on or off right away. It renders a `<label>` row — track, thumb, label text and Ark's hidden input — so the whole row is the target. Use `defaultChecked` for uncontrolled state, or `checked` with `onCheckedChange` for controlled; the callback receives the next checked value first and Ark's `SwitchCheckedChangeDetails` second, so `onCheckedChange={setChecked}` is a one-liner. `disabled`, `invalid`, `required`, `name`, `form` and `value` pass through to Ark's machine. Use `aria-label` or `aria-labelledby` when the Switch has no visible label; these and `aria-describedby` go to the input.

```tsx
import { Switch } from '@patapsco/oriole'
import { createSignal } from 'solid-js'

const UncontrolledExample = () => <Switch defaultChecked>Snap to grid</Switch>

function ControlledExample() {
  const [checked, setChecked] = createSignal(false)
  return (
    <Switch checked={checked()} onCheckedChange={setChecked}>
      Live updates
    </Switch>
  )
}
```

The parts layer composes the same styled parts by hand with Ark's own prop signatures — on the parts, `onCheckedChange` keeps Ark's signature and takes the details object alone. `Switch.RootProvider` pairs with Ark's `useSwitch` for externally owned machines, and `Switch.Context` exposes the machine state to descendants.

```tsx
const ComposedExample = () => (
  <Switch.Root defaultChecked onCheckedChange={(details) => console.log(details.checked)}>
    <Switch.Control>
      <Switch.Thumb />
    </Switch.Control>
    <Switch.Label>Snap to grid</Switch.Label>
    <Switch.HiddenInput />
  </Switch.Root>
)
```

### Collapsible

`Collapsible` shows or hides a group of content. Pass text or non-interactive markup to `trigger` and place the content in `children`. Use `defaultOpen` for uncontrolled state, or `open` and `onOpenChange` for controlled state; the callback receives the next `open` value first and `CollapsibleOpenChangeDetails` second. `OrioleProvider` can replace the built-in `chevronRight`. Set `dir="rtl"` on the prop layer or use Ark's `LocaleProvider` for a subtree.

```tsx
import { Collapsible } from '@patapsco/oriole/collapsible'

;<Collapsible trigger="Layers" defaultOpen>
  <a href="#roads">Roads</a>
</Collapsible>
```

The parts layer exposes `Collapsible.Root`, `RootProvider`, `Trigger`, `Indicator`, `Content` and `Context`. The root callback keeps Ark's details-only signature.

## Exports

| Import                             | What it is                                        |
| ---------------------------------- | ------------------------------------------------- |
| `@patapsco/oriole`                 | Every component                                   |
| `@patapsco/oriole/button`          | Button only                                       |
| `@patapsco/oriole/collapsible`     | Collapsible and its types                         |
| `@patapsco/oriole/divider`         | Divider only                                      |
| `@patapsco/oriole/icon`            | Icon only                                         |
| `@patapsco/oriole/panel`           | Panel only                                        |
| `@patapsco/oriole/provider`        | OrioleProvider and its props                      |
| `@patapsco/oriole/switch`          | Switch only                                       |
| `@patapsco/oriole/styles.css`      | All component styles                              |
| `@patapsco/oriole/button.css`      | Button styles, including the icon styling it uses |
| `@patapsco/oriole/collapsible.css` | Collapsible styles, including icon styles         |
| `@patapsco/oriole/divider.css`     | Divider styles only                               |
| `@patapsco/oriole/icon.css`        | Icon styles only                                  |
| `@patapsco/oriole/panel.css`       | Panel styles only                                 |
| `@patapsco/oriole/switch.css`      | Switch styles only                                |
| `@patapsco/oriole/package.json`    | Package metadata                                  |

JavaScript entries offer uncompiled JSX (`solid`), a precompiled browser build (`browser`), and a server build (`worker` and `node`). CSS is plain CSS in `@layer oriole`, targeted at `data-scope`/`data-part` — it is imported explicitly and never injected at runtime.

The precompiled browser build supports hydration with the precompiled server build. For uncompiled JSX, compile both server and client with SSR enabled.

## Component variables

Each component exposes the documented `--ori-*` tuning hooks, each defaulting to a semantic token:

- `--ori-button-gap` — gap between children (default `calc(var(--ptp-space) * 1.5)`)
- `--ori-button-height` — control height (default `--ptp-control-height-md`, `--ptp-control-height-lg` at `size="lg"`)
- `--ori-button-padding-x` — horizontal padding (default `calc(var(--ptp-space) * 2.5)`, `--ptp-space-4` at `size="lg"`)
- `--ori-button-radius` — corner radius (default `--ptp-radius`)
- `--ori-collapsible-trigger-height` — minimum trigger height (default `--ptp-control-height-md`)
- `--ori-collapsible-indent` — content inline-start padding (default `--ptp-space-8`, 32px)
- `--ori-icon-size` — icon width and height (default `--ptp-icon-size`, or `--ptp-icon-size-lg` at `size="lg"`)
- `--ori-panel-background` — panel fill (default `--ptp-color-surface`)
- `--ori-panel-radius` — panel corner radius (default `--ptp-radius`)
- `--ori-panel-padding` — body padding (default `--ptp-space-3`, `--ptp-space-4` at comfortable density)
- `--ori-divider-color` — line color (default `--ptp-color-border-subtle`, `--ptp-color-border` when vertical)
- `--ori-switch-width` — track width (default `--ptp-space-7`, 28px)
- `--ori-switch-height` — track height (default `--ptp-space-4`, 16px)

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

New components get a folder under `src/`, with an `index.ts` and a stylesheet named after the folder. The JavaScript and CSS builds discover the folder automatically.

1. Add a CSS `@import` for each component whose styles it uses (for example, `@import "../icon/icon.css";`).
2. Re-export the component from `src/index.ts` and add its JavaScript and CSS subpaths to `package.json`.
3. List the new subpaths in the export table.

### Component internals

Every Ark-based component is built the same way: `anatomy.ts` declares its part names with `defineParts`, thin wrappers spread the parts' `data-scope`/`data-part` onto Ark's components, and the prop layer is assembled from those parts with the internal `useOrioleProps` helper — never a copied pattern.

`useOrioleProps(props, { machineKeys, callbacks, defaults })` returns two reactive prop bundles. Spread `machineProps` onto Ark's Root: it contains the declared `machineKeys` and the adapted callbacks. For example, `callbacks: { onCheckedChange: 'checked' }` calls the current Oriole callback with `(details.checked, details)`. Spread `elementProps` onto the part that renders the element: native attributes pass through unchanged. Each key in `defaults` opts into its visual attribute (`intent` → `data-intent`, `variant` → `data-variant`, `size` → `data-size`); an explicit prop wins over its default. A component must supply a default for every visual prop it declares, including optional props. Button supplies all three defaults, including `size: 'md'`. Switch and Collapsible supply none. When Ark's Root renders the element, as it does for Switch and Collapsible, spread both bundles onto it. When Root only provides context, spread `elementProps` onto the appropriate rendered part instead. Only the prop layer uses the helper; the parts layer keeps Ark's signatures.

Lessons that apply to every new component:

- [ ] Add a browser test with forced colors active so parts, state, and focus remain distinguishable.
- [ ] Give a visually hidden, absolutely positioned input a positioned parent so it stays inside scroll containers.
- [ ] Send accessible-name and description attributes to the focusable element, and test the computed name.
- [ ] Hide visually hidden parts with Oriole CSS; do not depend on Ark's inline styles.
- [ ] Use logical properties for parts that move or sit on one side.
- [ ] Use explicit direction attributes instead of `:dir()` in component CSS.
- [ ] Add a hydration test for the component in both the uncompiled Vite and precompiled builds.

First browser-test run needs `pnpm exec playwright install chromium firefox webkit`.

Upstream: [Storybook](https://storybook.js.org) with [`storybook-solidjs-vite`](https://github.com/solidjs-community/storybook), [Vitest browser mode](https://vitest.dev/guide/browser/), [Ark UI](https://ark-ui.com), [SolidJS](https://www.solidjs.com).
