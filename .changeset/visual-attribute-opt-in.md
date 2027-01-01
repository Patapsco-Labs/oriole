---
"@patapsco/oriole": patch
---

Stop emitting the unsupported `data-size="md"` attribute on Switch and Collapsible. Use their `data-scope` and `data-part` attributes to style their roots instead. Button keeps its `data-size`, `data-intent`, and `data-variant` attributes.
