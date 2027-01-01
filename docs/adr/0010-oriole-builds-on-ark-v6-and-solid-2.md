# 10. Oriole builds on Ark UI v6 and Solid 2

Date: 2026-12-31
Status: Accepted. Supersedes ADR 0004.

## Context

ADR 0004 chose Ark UI on Solid 1 because Ark had no Solid 2 release. On 2026-12-27 Ark published `@ark-ui/solid` 6.0.0-next.1, the first version that requires Solid 2. Solid 2 has been stable since November.

Ark v6 also replaces `data-scope` and `data-part` with one attribute per part (`data-switch-root`). Oriole had made the old pair its public styling contract, so starting on v5 would have meant breaking every user's CSS later.

We looked at Kobalte again. Version 2 is stable on Solid 2 and covers v0.1, but it has no tree view, floating panel, tags input or editable text, and it is Solid only.

Checked in Chrome on 2026-12-31 with Solid 2.0.6, Ark 6.0.0-next.1 and TypeScript 7.1.2: Switch, Slider, Tooltip, Menu with a submenu, and Collapsible worked; Oriole's design CSS applied unchanged using Oriole's own part names; server rendering, Storybook 11, stories inside MDX pages, unit tests, and browser, server and uncompiled builds worked. Firefox and WebKit were not checked.

## Decision

- Oriole wraps **Ark UI v6** (`@ark-ui/solid`), pinned to an **exact version** while v6 is a prerelease. Components with no behavior are plain markup.
- Oriole targets **Solid 2** (`solid-js ^2.0.0` and `@solidjs/web ^2.0.0` as peer dependencies). JSX uses `"jsxImportSource": "@solidjs/web"`.
- **Oriole sets its own part names.** Every part gets `data-scope` and `data-part` from Oriole's own list, whatever attributes Ark adds. Oriole's CSS, tests and docs never use Ark's part attributes. State attributes such as `data-state`, `data-highlighted` and `data-disabled` do come from Ark.
- Oriole publishes under npm's **`next`** tag until Ark v6 is stable.
- Each Ark update is its own PR, with the story tests passing in all three browsers.

## Consequences

- No Solid 1 support, and no migration to plan.
- Ark can rename its attributes without breaking anyone's CSS, and one component could move to another library without changing Oriole's public names.
- Every part needs its name set in Oriole's code. A test fails if one is missing.
- Ark has given no date for a stable v6, and a prerelease can change. The exact pin means those changes reach us only when we choose.
- Some Solid libraries still target Solid 1, TanStack Virtual among them. Check before planning the data grid.
- `oriole-react` stays possible: Ark has the same components for React, and Oriole's names carry over.
