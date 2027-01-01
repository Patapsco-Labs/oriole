# Oriole

A SolidJS component library for dense, data-heavy desktop apps.

Status: early development. Nothing is on npm yet.

## Packages

| Package                               | What it is                                                                           |
| ------------------------------------- | ------------------------------------------------------------------------------------ |
| [`@patapsco/tokens`](packages/tokens) | Design tokens as CSS custom properties, with dark and light themes and two densities |
| `@patapsco/oriole`                    | The components. Coming next.                                                         |

## Development

Needs Node 22.12 or later and pnpm.

```sh
pnpm install
pnpm check
```

`pnpm check` runs everything CI runs: lint, type check, tests and build.

Read [AGENTS.md](AGENTS.md) for how work is done here. It is written for coding agents, and the same rules apply to people.

## License

MIT
