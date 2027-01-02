---
title: Docs site: generated props, parts and variables
labels: size:m,area:oriole,ready-for-agent
blocked_by: 02
milestone: 3
---

## Parent

Spec: Oriole docs site (docs/specs/2026-12-22-oriole-docs.md): {{spec:oriole-docs}}

## What to build

The reference half of a component page, generated from the code so it can't drift. Button and Collapsible get it first: Button for its props, Collapsible for its parts.

## Design

Page: [`docs/design/docs-site.html`](../../design/docs-site.html) · Picture: [`docs-site.png`](../../design/img/docs-site.png) · How to use them: [`docs/design/README.md`](../../design/README.md)

See Props, Parts and data attributes, and Component variables. Names, types and defaults are in Plex Mono, tables scroll sideways inside their own box, and inherited attributes are one line under the props table.

## What makes this tricky

- TypeDoc already runs for Button, with the docs app's own TypeScript 6. Its output lists 235 members for `ButtonBaseProps`, nearly all inherited from the native button.
- `ButtonProps` is a combination of types, because `iconOnly` requires `aria-label`. TypeDoc reports that as an intersection with a union, not a plain list of props.

## Acceptance criteria

- [ ] An MDX page adds all its reference tables by naming the component once
- [ ] **Props:** name, type, default and description, for the props Oriole adds or changes. Inherited native attributes become one line that links to the element's page on MDN
- [ ] Props that depend on each other are shown as one list with the rule written out, such as “`iconOnly` requires `aria-label`”
- [ ] Shared types are written out, so a reader sees `"md" | "lg"`, not `OrioleVisualProps['size']`
- [ ] Defaults come from `@default` in the doc comments. A test checks Button's against the defaults in its code
- [ ] **Parts and data attributes:** parts come from the component's `anatomy.ts`. The attributes listed for each part are ones it really renders, checked by a test
- [ ] **Component variables:** `--ori-*` names and defaults come from the component's CSS, including different defaults for `size="lg"`
- [ ] The build fails, naming the component and prop, if a page's component has no generated props, or a prop or variable has no description
- [ ] The hand-written props table on the Button page is gone, and so is the README's list of variables if the site now covers it
- [ ] Unit tests cover plain props, the `ButtonProps` case and a component with parts
- [ ] Looks like the design page in dark and light, compact and comfortable; any difference is explained in the PR
