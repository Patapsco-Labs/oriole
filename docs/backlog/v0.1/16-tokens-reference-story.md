---
title: Tokens reference story
labels: size:s,area:tokens,ready-for-agent
blocked_by: 02 03 04
milestone: later
---

## Parent

Spec: @patapsco/tokens (docs/specs/2026-12-11-tokens.md): {{spec:tokens}}

## What to build

A Storybook page that shows every token in both themes, used as the visual baseline for token changes.

## Design

Page: [`docs/design/tokens.html`](../../design/tokens.html) · Picture: [`tokens.png`](../../design/img/tokens.png) · How to use them: [`docs/design/README.md`](../../design/README.md)

The story shows the same groups in the same order as the page. The page also shows each intent as it is used: text on solid, on hover, and on subtle with its border.

## Acceptance criteria

- [ ] Story renders every scale, semantic color, data color, type, spacing, size, radius, elevation and motion token
- [ ] Screenshot comparison in CI for dark and light
- [ ] The list comes from the generated token names, so a new token appears without editing the story
- [ ] Covers everything on `docs/design/tokens.html`, plus motion and stacking tokens
