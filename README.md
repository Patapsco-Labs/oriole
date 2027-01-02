# Oriole

A SolidJS component library for dense, data-heavy desktop apps.

Status: early development. Nothing is on npm yet.

## Packages

| Package                               | What it is                                                                           |
| ------------------------------------- | ------------------------------------------------------------------------------------ |
| [`@patapsco/tokens`](packages/tokens) | Design tokens as CSS custom properties, with dark and light themes and two densities |
| [`@patapsco/oriole`](packages/oriole) | The components                                                                       |

## Development

Needs Node 22.12 or later and pnpm.

```sh
pnpm install
pnpm check
```

Run Storybook (blocking dev server):

```sh
pnpm storybook        # http://localhost:6006
```

Run the docs site (builds dependencies first, then a blocking dev server):

```sh
pnpm docs:dev         # http://localhost:5173
```

The story browser tests need Playwright browsers once:

```sh
pnpm exec playwright install chromium firefox webkit
pnpm turbo run build --filter @patapsco/oriole
pnpm test:stories
```

`pnpm check` runs everything CI runs: lint, type check, tests and build.

Read [AGENTS.md](AGENTS.md) for how work is done here. It is written for coding agents, and the same rules apply to people.

## License

MIT
