# 5. Oriole styling is plain CSS on semantic tokens

Date: 2026-12-11
Status: Accepted (amended 2026-12-31: part names are Oriole's own, ADR 0010)

## Context

Oriole ships to apps on many stacks and on locked-down networks that often enforce a strict Content Security Policy (no `unsafe-inline`). Customers want to rebrand it without forking. We considered plain CSS, Sass, and Panda CSS (the natural pair for Ark). Panda would make its config the source of truth for tokens, push its build onto every consumer or ship generated atomic classes, and keep styles in TypeScript. Sass adds build-time variables that compete with runtime tokens.

## Decision

- Oriole's styles are **plain modern CSS**, one file per component, built and downleveled with **Lightning CSS** using the repo's shared browserslist query.
- All Oriole rules live in **`@layer oriole`**, so app CSS wins without specificity fights.
- Selectors target **`data-scope` and `data-part` attributes that Oriole sets itself**, not class names and not Ark's own part attributes.
- CSS is **imported explicitly** by the app (all-in-one or per component). Oriole never injects styles at runtime.
- Oriole reads **semantic tokens only** (`--ptp-*`, defined by `@patapsco/tokens`), never primitive tokens, raw colors or raw sizes.
- Each component defines documented **component variables** (`--ori-<component>-<property>`) that default to semantic tokens. They are the supported way to tune one component.
- **Theme and density** switch by attribute (`data-ptp-theme`, `data-ptp-density`) on any element, changing semantic token values. Defaults are dark and compact. There is no JavaScript theme context.
- `@patapsco/tokens` is a **peer dependency** of Oriole.

## Consequences

- Oriole works under a strict CSP and in apps with no Solid build step for styles.
- Rebranding, theming and density are token changes, not forks. Customers can override any rule with ordinary CSS.
- The same CSS serves a future `oriole-react`.
- Component variables are public API: renaming one is a breaking change and needs a changeset.
- We give up Sass mixins and Panda's typed style props. Lightning CSS handles nesting and older-browser output.
