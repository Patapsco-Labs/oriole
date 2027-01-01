---
"@patapsco/oriole": minor
---

Give Button the full visual vocabulary: `intent` (`none`, `primary`, `success`, `warning`, `danger`), `variant` (`solid`, `outline`, `minimal`) and `size` (`md`, `lg`, relative to density). `startIcon`/`endIcon` draw a decorative `IconSource` before or after the label, `iconOnly` makes a square button that requires `aria-label`, and `loading` marks the button `aria-disabled`/`aria-busy` and blocks pending activation — pointer, Enter/Space and form submission — while keeping focus, swapping the leading icon for the built-in `loader`, replaceable through `OrioleProvider`. `button.css` now includes the icon styles it needs.
