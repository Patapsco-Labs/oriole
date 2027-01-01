# @patapsco/tokens

Design tokens for Patapsco, shipped as CSS custom properties. The source of truth is W3C Design Tokens (DTCG) JSON in `tokens/`, built into `dist/tokens.css` by Style Dictionary.

## Use

```js
import '@patapsco/tokens/tokens.css'
```

Every token is a `--ptp-*` variable: the five color scales — sand, river, green, amber and red (`--ptp-sand-1` through `--ptp-red-12`), semantic colors (`--ptp-color-bg`, `--ptp-color-text`, `--ptp-color-primary-solid`, …), data colors for maps and charts (`--ptp-data-*`), the type and spacing scales (`--ptp-font-*`, `--ptp-text-*`, `--ptp-space-*`), sizing (`--ptp-control-height-*`, `--ptp-row-height`, `--ptp-navbar-height`, `--ptp-icon-size*`, `--ptp-radius*`, `--ptp-border-width`), motion (`--ptp-duration` drops to zero under `prefers-reduced-motion`; `--ptp-ease` sets the curve), elevation (`--ptp-elevation-*`) and stacking (`--ptp-z-*`).

## Theme and density

Two attributes switch the values, on any element:

- `data-ptp-theme="dark" | "light"` — dark is the default (`:root`)
- `data-ptp-density="compact" | "comfortable"` — compact is the default (`:root`)

The attributes nest independently: a `data-ptp-theme="light"` panel inside a dark app gets light values, and each theme resets the other so a dark subtree inside it flips back. Semantic tokens follow the nearest element (including itself) carrying the attribute; app CSS reads the semantic tokens and inherits the switch for free.

## Fonts

`tokens.css` alone downloads nothing: if IBM Plex is unavailable, the stacks use metric-matched local fallbacks (Arial or Liberation Sans, Courier New or Liberation Mono) where installed, then system or generic fonts. Opt into the bundled IBM Plex fonts — SIL Open Font License, `dist/woff2/OFL.txt` — with:

```js
import '@patapsco/tokens/fonts.css'
```

That stylesheet only references the `.woff2` files inside the package (Latin and Latin Extended subsets; Sans 400/500/600, Mono 400), so apps on air-gapped networks can use it. The binaries are vendored unmodified from [`@fontsource/ibm-plex-sans`](https://www.npmjs.com/package/@fontsource/ibm-plex-sans) and [`@fontsource/ibm-plex-mono`](https://www.npmjs.com/package/@fontsource/ibm-plex-mono) 6.0.2. Fallback metrics use [`size-adjust` and the ascent/descent overrides](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@font-face/size-adjust) to reduce layout shifts when the web fonts are skipped or blocked.

For tabular data, coordinates and timestamps, `--ptp-font-numeric` supplies the numeric variant:

```css
font-variant-numeric: var(--ptp-font-numeric);
```

## Build

`pnpm build` from the repo root (or `pnpm --filter @patapsco/tokens build`) reads `tokens/*.json` and writes `dist/tokens.css`. Once dependencies are installed, the build is fully offline: no network calls, no CDN, no telemetry.

The build checks semantic color coverage, WCAG contrast, and perceptual distance between intent fills in both themes, and refuses to write CSS when a check fails. The pairs and minimums are declared in `tokens/semantic-color.json`. Tests compare the built CSS with the design sheet and run the build against invalid token sets.
