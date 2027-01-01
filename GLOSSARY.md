# Glossary

The words this project uses, defined once. Agents and humans use these terms exactly, in code, issues, commits and PRs. Add a term when a decision makes one necessary (the `domain-modeling` skill does this as you go).

## Packages and layers

- **Package**: one published library under `@patapsco/<name>`.
- **Engine**: a package with logic and no UI framework dependency, written in plain TypeScript. Raven, Linnet and Pelican are engines. _Avoid:_ core, lib.
- **Adapter**: a thin package that connects an engine to a UI framework, named `<engine>-solid`. Adapters render; engines decide. _Avoid:_ binding, wrapper.
- **Widget**: a ready-made UI piece built from an engine, an adapter and Oriole components, such as a layer list or a time slider. _Avoid:_ control, plugin.
- **Component**: a general UI building block in Oriole, such as a button or a panel. Components know nothing about maps, data or graphs.
- **Token**: a design value (color, spacing, type size, radius) exposed as a CSS variable by `@patapsco/tokens`.

## Components (Oriole)

- **Part**: one named piece of a component (Root, Trigger, Content, Item), exposed in markup as `data-scope="<component>"` and `data-part="<part>"`. Oriole sets both itself (ADR 0010). Oriole's CSS targets parts. _Avoid:_ slot, subcomponent.
- **Intent**: what an element means, set with the `intent` prop: `none`, `primary`, `success`, `warning` or `danger`. _Avoid:_ color, tone, status.
- **Variant**: how much visual weight an element has, set with the `variant` prop: `solid`, `outline` or `minimal`. _Avoid:_ appearance, kind.
- **Size**: an element's scale within the current density, set with the `size` prop: `md` (default) or `lg`, one step larger. There is no `sm`: nothing interactive goes below 24px.
- **Theme**: the set of semantic token values for a color scheme (`dark`, `light`, later `high-contrast`), switched with `data-ptp-theme` on any element. Dark is the default. _Avoid:_ mode, skin.
- **Density**: how tightly controls are spaced and sized (`compact` or `comfortable`), switched with `data-ptp-density` on any element. Compact is the default. _Avoid:_ spacing mode, scale.
- **Component variable**: a CSS variable Oriole defines for one component, named `--ori-<component>-<property>`, that defaults to a semantic token and is the documented way to tune that component.
- **Styling contract**: the hooks app CSS may rely on: part names (`data-scope`/`data-part`), `data-intent`/`data-variant`/`data-size`, component variables and `@layer oriole`. Renaming any of them is a breaking change.
- **Anatomy list**: the declared part names of one component, written with Oriole's internal `defineParts` in an `anatomy.ts` beside it. The component's markup, CSS, docs and the styling-contract check read it. _Avoid:_ part map, slots.
- **Prop layer**: a component's prop-driven API (`<Dialog title="..." />`), built from its parts. Change callbacks receive the value first and Ark's details second.
- **Parts layer**: a component's styled parts, exported under the component's name (`Dialog.Root`, `Dialog.Content`) as the escape hatch for layouts the prop layer doesn't cover. Callbacks keep Ark's signatures.
- **Portal target**: the element overlays render into, set for a subtree with `OrioleProvider` (nearest provider wins; AppShell provides itself), `document.body` otherwise. Separate `render()` roots such as map popups need their own provider. Anything fullscreened must contain AppShell's banner; a map maximizes inside AppShell rather than going fullscreen on its own.
- **Banner**: a full-width strip at the top or bottom of the app for a message everyone must see, such as the environment name. Generic: any text, any colors. _Avoid:_ alert, callout (a callout sits inside content).
- **Layout** (AppShell): the frame's arrangement, set with the `layout` prop: `navbar` or `sidebar`. _Avoid:_ variant (reserved for visual weight).
- **Icon**: a small UI glyph rendered by Oriole's `Icon` component, from any icon set. _Avoid:_ symbol.
- **Icon data**: an icon as a list of `[tag, attributes]` pairs on a 24px grid, the format Lucide and Tabler publish. _Avoid:_ icon definition.
- **Built-in icon**: one of the few icons Oriole's own components draw, such as the menu chevron. Each has a name and can be replaced through `OrioleProvider`.
- **Map symbol**: a glyph drawn on a map to mark a feature (Pinhead) or a military unit (milsymbol). Map symbols belong to Raven, not Oriole. _Avoid:_ map icon, marker icon.
- **Story**: one rendered example of a component state in Storybook. Stories are the single set of examples: Storybook, tests and the docs site all use them.
- **Docs site**: the public documentation for one product, such as Oriole. Each product has its own. Storybook is for maintainers and is not a docs site.
- **Site kit**: the reusable part of a docs site, holding no product's content. _Avoid:_ docs framework, theme.
- **Browser floor**: the oldest browser versions every package supports, set by the shared browserslist query (`baseline widely available` plus `Firefox ESR`).

## Tokens

- **Primitive token**: a raw design value, such as one step of a color scale (`--ptp-river-9`) or a spacing step (`--ptp-space-4`). Components don't read primitives directly. _Avoid:_ base token, core token.
- **Semantic token**: a token named for its purpose (`--ptp-color-surface`, `--ptp-control-height-md`) whose value changes with theme and density. Oriole reads only semantic tokens. _Avoid:_ alias token.
- **Scale**: a twelve-step set of primitive colors for one hue (sand, river, green, amber, red), with fixed roles per step: 1–2 backgrounds, 3–5 component backgrounds, 6–8 borders, 9–10 solid fills, 11–12 text. _Avoid:_ ramp (reserved for data colors).
- **Data color**: a `--ptp-data-*` token for maps and charts: categorical colors, sequential ramps and diverging ramps. Data colors are separate from interface scales. _Avoid:_ chart color, layer color.

## Work and agents

- **Spec**: a written description of a feature, agreed before work starts. Lives as an issue and in `docs/specs/`.
- **Ticket**: one GitHub issue sized to fit a single agent session. _Avoid:_ task, story.
- **Size**: the label `size:xs` to `size:xl` that decides who works on a ticket.
- **Egress**: any network request leaving the user's machine or network. Shipped code has none by default.
