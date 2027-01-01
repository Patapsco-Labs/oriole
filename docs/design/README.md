# Design

How Oriole should look. One page per component, linked from its ticket. Open the `.html` files in a browser; the pictures are the same pages.

| Page | Shows | Picture | Tickets |
| --- | --- | --- | --- |
| [button.html](button.html) | Button | [button.png](img/button.png) | 02, 08 |
| [icon-panel-divider.html](icon-panel-divider.html) | Icon, Panel, Divider | [icon-panel-divider.png](img/icon-panel-divider.png) | 09 |
| [switch.html](switch.html) | Switch | [switch.png](img/switch.png) | 10 |
| [slider.html](slider.html) | Slider | [slider.png](img/slider.png) | 11 |
| [tooltip.html](tooltip.html) | Tooltip | [tooltip.png](img/tooltip.png) | 12 |
| [menu.html](menu.html) | Menu | [menu.png](img/menu.png) | 13 |
| [collapsible.html](collapsible.html) | Collapsible | [collapsible.png](img/collapsible.png) | 14 |
| [tokens.html](tokens.html) | Every token | [tokens.png](img/tokens.png) | 03, 04, 16 |
| [icons.html](icons.html) | Icon gallery | [icons.png](img/icons.png) | 19 |
| [docs-site.html](docs-site.html) | Docs site, Button page | [docs-site.png](img/docs-site.png) | docs site 02 to 04 |

## How to use a page

- **Start from its CSS.** The page's first `<style>` blocks are the component's styles, already written for Oriole: Oriole's own part names (ADR 0010), `@layer oriole`, semantic `--ptp-*` tokens and `--ori-*` variables. Copy them into the component and adjust. Blocks marked `data-from` belong to another component.
- **Copy the parts, not the markup.** The markup inside `<template>` is static. Ark supplies the behavior, hidden inputs, roles and positions. Inline styles stand in for positions Ark sets.
- **Ignore `data-demo`.** It forces a hover or focus style so the picture can show it.
- **Match all four panes:** dark and light, compact and comfortable.
- **Your browser needs IBM Plex installed** to match the pictures exactly. Ticket 04 ships the fonts.

## When something disagrees

1. The specs and decision records win on names, props, sizes and accessibility.
2. These pages win on how it looks.
3. If a page can't be matched without breaking a spec, say so in the PR. Don't quietly pick one.

## Changed from the first design sheet

These pages follow the specs where the first sheet didn't:

| | First sheet | These pages |
| --- | --- | --- |
| Text, compact | 13px | 14px in both densities |
| Large button | 36px | 30px compact, 40px comfortable |
| Icons beside text | 14px | 16px |
| Table row | 26px and 34px | 24px and 30px |
| Navbar | 44px | 40px and 50px |
| Slider thumb | 14px | 14px painted, 24px to grab |
| Outlined button edge | sand 8 | sand 9, to reach 3:1 |
| Solid hover, dark theme | lighter | darker where the text is white |
| Outlined style | `outlined` | `variant="outline"` |

`tokens.css`, `demo.css` and `demo.js` only serve these pages. Nothing in `packages/` may import them.
