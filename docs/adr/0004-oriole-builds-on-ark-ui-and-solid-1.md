# 4. Oriole builds on Ark UI and Solid 1

Date: 2026-12-11
Status: Superseded by ADR 0010 on 2026-12-31. Its claim that Ark v6 renames only a few attributes was wrong.

## Context

Oriole's components need keyboard handling, focus management, ARIA wiring and overlay positioning. Writing that ourselves for about 45 components is most of the cost of a component library, and accessibility bugs matter to customers with Section 508 obligations. ADR 0002 makes Oriole SolidJS, but we may want a React version of Oriole later.

The options were Kobalte (Solid-native, Radix-like), Ark UI (Zag state machines with packages for Solid, React, Vue and Svelte), or writing the behavior ourselves.

Solid 2 reached stable on 2026-11-16. Ark's Solid 2 support (Ark v6, on Zag v2) is merged on Ark's `v6` branch but not yet published to npm; npm's `next` tag is still 6.0.0-next.0, which is Solid 1 code.

## Decision

- Oriole wraps **Ark UI** (`@ark-ui/solid` 5.x). Components with no behavior are plain markup.
- Oriole targets **Solid 1.9** (`solid-js ^1.9` peer dependency) now.
- To keep the later upgrade cheap, Oriole code does not use `classList`, `use:` directives, `createResource` or `Suspense`, and all `solid-js/web` imports go through one internal module.
- Each component exports a prop-driven API built from its styled parts, and the parts themselves (see the Oriole spec).

## Consequences

- Behavior and accessibility come from a maintained, tested library; Oriole is mostly styling, API and composition.
- Ark renders the same parts and `data-scope`/`data-part` attributes in every framework, so Oriole's CSS and anatomy carry over to a future `oriole-react` unchanged. The TSX would still be rewritten.
- Oriole adds a runtime dependency on `@ark-ui/solid` and its `@zag-js/*` packages. Neither makes network requests.
- Moving to Solid 2 and Ark v6 will be one deliberate major Oriole release, once Ark v6 is published and stable. Ark v6 renames a few `data-*` attributes (mostly tree view and floating panel); Ark's codemod rewrites them in CSS.
- If Ark stops being maintained, Zag machines can be used directly, keeping the same CSS hooks.
