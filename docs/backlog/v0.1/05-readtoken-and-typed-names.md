---
title: Token name object, readToken, readColor and watchTokens
labels: size:s,area:tokens,ready-for-agent
blocked_by:
milestone: later
---

## Parent

Spec: @patapsco/tokens (docs/specs/2026-12-11-tokens.md): {{spec:tokens}}

## What to build

JavaScript can use tokens safely: a generated object of typed token names, and runtime helpers that read values on an element (colors as RGBA arrays for WebGL) and report theme or density changes. See the spec's "Token names and runtime helpers".

## Design

Nothing visual. `docs/design/tokens.css` lists the full set of names the generated object should cover once tickets 03 and 04 are in. `docs/design/tokens.html` nests all four theme and density combinations, so it makes a good fixture for the browser tests.

## Acceptance criteria

- [ ] The build generates a nested name object (`color.primary.solid` is `"--ptp-color-primary-solid"`) with exact string types and per-kind union types; a group's plain token is `default`
- [ ] `readToken(element, name)` returns the resolved string; `readColor(element, name)` accepts only color names and returns `[r, g, b, a]`
- [ ] `watchTokens(element, callback)` runs now and on any `data-ptp-theme` or `data-ptp-density` change on the element or an ancestor, using one shared observer, and returns `stop()`
- [ ] Browser tests: same token gives different values in dark and light; flipping an ancestor's theme fires the callback; a nested light panel in a dark app is handled; no calls after `stop()`
- [ ] Type tests: a misspelled name and a non-color name passed to `readColor` both fail type-checking
- [ ] Doc comments with a short example on each export
