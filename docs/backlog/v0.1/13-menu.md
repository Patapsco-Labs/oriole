---
title: Menu
labels: size:m,area:oriole,ready-for-agent
blocked_by: 12 docs-site/07
milestone: 4
---

## Parent

Spec: Oriole (docs/specs/2026-12-11-oriole.md): {{spec:oriole}}

## What to build

Menus for layer actions and right-click menus.

## Design

Page: [`docs/design/menu.html`](../../design/menu.html) · Picture: [`menu.png`](../../design/img/menu.png) · How to use them: [`docs/design/README.md`](../../design/README.md)

- **Container:** `surface-raised`, `border` edge, elevation 3, 4px padding, at least 220px wide.
- **Item:** one control height tall, with a 16px muted icon, the label, then the shortcut in muted Plex Mono. Submenu items end in a chevron and stay highlighted while the submenu is open.
- **States:** highlighted is `surface-hover`, checked is `surface-selected` with `primary-text`, disabled is 50% opacity.
- **Destructive items** use `danger-text` and highlight with `danger-subtle`. Put them last, after a separator.

Start from the page's Menu `<style>` block. `item-shortcut` is Oriole's own part, so list it in the menu's `defineParts`.

**Ark v6 needs the items inside `Menu.List`,** inside `Menu.Content`. Without it, the mouse works but the arrow keys and Enter do nothing. Submenus need their own `Menu.List` too.

## Acceptance criteria

- [ ] Menu on Ark's Menu with item, separator, group label and submenu parts; prop layer for the common case
- [ ] Right-click (context) trigger; keyboard shortcut labels; danger-intent items
- [ ] Renders through the portal target; works inside a fullscreen container
- [ ] The prop layer adds `Menu.List` itself, and the parts layer exports it
- [ ] Stories, interaction tests including arrow keys, Enter, Escape and opening a submenu with the right arrow, axe clean
- [ ] The submenu chevron and the check mark are the built-in `chevronRight` and `check` icons
- [ ] Checkable items, using Ark’s checkbox item
- [ ] **Blocked inline styles:** with `style-src-attr 'none'`, the menu, its submenus and the right-click menu open in the right place
- [ ] **High contrast:** the highlighted, checked and disabled items can be told apart with forced colors on. The design marks the first two with backgrounds, which that mode replaces
- [ ] **Right-to-left:** submenus open to the left, the left arrow opens them, and the submenu chevron points left. CSS uses logical properties (`padding-inline-start`, not `padding-left`); fix the one in the design page too
- [ ] The menu is named by its trigger, and a right-click menu accepts `aria-label`. Tests check the computed names
- [ ] A menu opened inside a scrolling container isn't cut off and doesn't make the page taller
- [ ] Looks like `docs/design/menu.html` in dark and light, compact and comfortable; any difference is explained in the PR
- [ ] Menu has its docs page, and a test shows a menu opened in a docs example follows the chosen theme
