# @patapsco/tokens

Design tokens for Patapsco, shipped as CSS custom properties. The source of truth is W3C Design Tokens (DTCG) JSON in `tokens/`, built into `dist/tokens.css` by Style Dictionary.

## Use

```js
import '@patapsco/tokens/tokens.css'
```

Every token is a `--ptp-*` variable: the sand and river color scales (`--ptp-sand-1` through `--ptp-sand-12` and `--ptp-river-1` through `--ptp-river-12`), semantic colors (`--ptp-color-bg`, `--ptp-color-text`, `--ptp-color-primary-solid`, …) and the medium control height (`--ptp-control-height-md`).

## Theme and density

Two attributes switch the values, on any element:

- `data-ptp-theme="dark" | "light"` — dark is the default (`:root`)
- `data-ptp-density="compact" | "comfortable"` — compact is the default (`:root`)

The attributes nest independently: a `data-ptp-theme="light"` panel inside a dark app gets light values, and each theme resets the other so a dark subtree inside it flips back. Semantic tokens follow the nearest element (including itself) carrying the attribute; app CSS reads the semantic tokens and inherits the switch for free.

## Build

`pnpm build` from the repo root (or `pnpm --filter @patapsco/tokens build`) reads `tokens/*.json` and writes `dist/tokens.css`. Once dependencies are installed, the build is fully offline: no network calls, no CDN, no telemetry.

The test in `src/tokens.test.ts` parses the built CSS and fails if a scale step, semantic token or density value is missing.
