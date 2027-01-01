# 11. Oriole works with any icon set

Date: 2026-12-31
Status: Accepted

## Context

Teams often have an icon set already. Earlier plans built Oriole on Tabler, converted at build time, with our own set added later.

Lucide and Tabler both publish their icons as the same plain data: a list of `[tag, attributes]` pairs on a 24px grid with a 2px stroke. Lucide also has Solid 2 components. Tabler's Solid package still targets Solid 1 and failed to build with Solid 2 on 2026-12-31, but its data works.

## Decision

- **`Icon` takes an `icon` prop** that is either icon data or a Solid component. Both get the same size, color and accessibility handling.
- **Icon data is the format Lucide and Tabler already use,** so their icons need no conversion. `@patapsco/icons` produces the same format.
- **Oriole depends on no icon package.** It ships only the few icons its own components draw (such as the menu chevron, check mark and loading spinner), taken from `@patapsco/icons`' source files.
- **Those built-in icons can be replaced** for a whole app or a subtree with `<OrioleProvider icons={{ ... }}>`. Names left out keep their default.
- **Anyone can publish an icon set.** A set is an npm package that exports icon data or Solid components. It needs no dependency on Oriole, no registration and no approval. `@patapsco/icons` is one such set, with no special treatment.

## Consequences

- Apps can use Lucide, Tabler, `@patapsco/icons`, their own SVGs or a mix.
- A set can also export an object of replacements for the built-in icons, so an app switches with one line: `<OrioleProvider icons={theirSet}>`.
- Installing Oriole never installs an icon set, and `@patapsco/icons` is not listed as a peer dependency, optional or otherwise.
- The icon data format is public API. Changing it is breaking.
- Adding a built-in icon name is a minor change. Renaming or removing one is breaking.
- Sets on another grid work if they are components, which carry their own `viewBox`. Data is always 24 by 24.
- Tabler's filled icons don't say in their data that they are filled, so `Icon` has a `filled` prop for them: solid fill, no stroke.
- Apps should import the icons they use, not Tabler's whole data file, which holds thousands.
