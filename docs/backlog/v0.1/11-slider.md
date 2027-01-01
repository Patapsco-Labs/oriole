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
- [ ] **Blocked inline styles:** Ark positions the thumbs and the filled range with inline styles, and its server markup hides the thumbs until they are measured. With `style-src-attr 'none'`, a server-rendered slider shows its thumbs and range in the right places after hydration, and they still move
- [ ] **High contrast:** the track, filled range, thumb, focus and disabled state can all be told apart with forced colors on. The design draws them with backgrounds only, which that mode replaces
- [ ] **Right-to-left:** the thumbs, filled range and arrow keys follow the text direction, in single and range mode
- [ ] **Names:** `aria-label`, `aria-labelledby` and `aria-describedby` reach the focusable element, and each thumb of a range slider has its own name (“Start time”, “End time”). Tests check the computed names, because axe misses this
- [ ] **Sizes:** works at any width, including percentages, with the thumb inside the track at both ends; changing `--ori-slider-thumb-size` or `--ori-slider-track-height` keeps everything centered
- [ ] Many sliders in a short scrolling box don't make the page taller
- [ ] Looks like `docs/design/slider.html` in dark and light, compact and comfortable; any difference is explained in the PR
- [ ] Slider has its docs page
