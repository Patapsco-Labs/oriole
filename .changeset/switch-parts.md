---
"@patapsco/oriole": minor
---

Add Switch, the first Ark-based component: a label-row toggle that works controlled (`checked` with `onCheckedChange`, which gets the next value first and Ark's `SwitchCheckedChangeDetails` second) or uncontrolled (`defaultChecked`), with `disabled`, `invalid`, `required`, `name`, `form` and `value`. `Switch.Root`, `RootProvider`, `Control`, `Thumb`, `Label`, `HiddenInput` and `Context` form the parts layer with Ark's own prop signatures. `useOrioleProps` now wraps value-first callbacks for Ark, and two checks guard the styling contract: CSS selectors may only use declared `data-scope`/`data-part` pairs, and no rendered element may wear an Ark part attribute without Oriole's. A checked invalid Switch uses the danger fill and matching thumb color.
