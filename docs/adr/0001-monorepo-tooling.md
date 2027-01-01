# 1. Monorepo tooling

Date: 2026-12-11
Status: Accepted (amended 2026-12-30: scope; amended 2026-12-31: TypeScript 7.1)

## Context

Oriole ships as several small packages that depend on each other (tokens, icons, components), plus a docs site. They need to build, test and release together, from one repository, by one person helped by coding agents.

## Decision

- **pnpm workspaces** for packages, with **Turborepo** for task running and caching.
- **Changesets** for versioning and changelogs. Every PR that changes a published package includes a changeset. Packages stay `0.x` until their APIs settle.
- **tsdown** to build each package to ESM with type declarations.
- **Biome** for linting and formatting (one tool, fast, no plugin sprawl).
- **Vitest** for unit tests and Vitest browser mode for component tests.
- Shared TypeScript settings in `tsconfig.base.json`, strict mode on.
- **TypeScript 7.1** (`~7.1.2`) for everything except one tool. TypeDoc, which generates the docs site's props tables, crashes on TypeScript 7 (0.28.20, tested 2026-12-31). The docs app therefore has its own TypeScript 6 dev dependency, used only by TypeDoc. Remove it when TypeDoc supports 7.1.
- Biome has its own parser and doesn't use the TypeScript package, so its version is independent.
- Packages publish under the `@patapsco` npm scope, MIT licensed.

## Consequences

- One `pnpm install` and one `pnpm check` cover the whole repo, for humans and agents alike.
- Agents can run a single package's tasks with `--filter`, keeping sessions fast.
- We depend on Turborepo and Changesets conventions; both are widely used and easy to leave.
