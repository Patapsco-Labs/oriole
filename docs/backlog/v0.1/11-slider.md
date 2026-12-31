---
title: Slider: single and range
labels: size:m,area:oriole,ready-for-agent
blocked_by: 10 docs-site/03
milestone: 4
---

## Parent

Spec: Oriole (docs/specs/2026-12-11-oriole.md): {{spec:oriole}}

## What to build

A Slider for layer opacity and a range Slider for the TimeSlider widget.

## Design

Page: [`docs/design/slider.html`](../../design/slider.html) · Picture: [`slider.png`](../../design/img/slider.png) · How to use them: [`docs/design/README.md`](../../design/README.md)

- **Label row:** label on the left, value on the right in Plex Mono. The value is always visible.
- **Track:** 4px, `border` color, with the chosen part in `primary-solid`.
- **Thumb:** a 14px rounded square in the `text` color, centered inside a 24px grab area. The focus ring goes around the 14px square, not the grab area.

Start from the page's Slider `<style>` block. Ark sets the positions that the page writes inline.

## Acceptance criteria

- [ ] Single and range modes on Ark's Slider; `value`, `defaultValue`, `onValueChange(value, details)`, min, max, step
- [ ] Thumbs meet the 24px minimum target; keyboard stepping works
- [ ] Stories for single, range, disabled, both themes and densities; interaction tests and axe clean
- [ ] Shows a label and the current value, with a prop to format the value (“65%”, “4–18 kn”)
- [ ] Looks like `docs/design/slider.html` in dark and light, compact and comfortable; any difference is explained in the PR
- [ ] Slider has its docs page
