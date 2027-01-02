# Backlog

Tickets by milestone, in the order to pick them up. Numbers are IDs, not the order.

Last reviewed 2027-01-01. Every ticket has a Design section that links to its page in [`docs/design`](../design/README.md).

## 1. Foundation

Done when a basic Button shows in Storybook with the full colors, fonts and sizes, and a test docs page can show it too.

| ID      | Ticket                                                                                   | Size | Blocked by |
| ------- | ---------------------------------------------------------------------------------------- | ---- | ---------- |
| 02      | [Oriole build and Storybook spike](v0.1/02-oriole-build-and-storybook-spike.md)          | l    | nothing    |
| 03      | [Full color system and its build checks](v0.1/03-color-system-and-checks.md)             | m    | nothing    |
| 04      | [Fonts and the size and spacing scale](v0.1/04-fonts-and-size-scale.md)                  | m    | nothing    |
| docs 01 | [Docs site spike: MDX and stories in a Solid app](docs-site/01-mdx-and-stories-spike.md) | m    | 02         |

## 2. First components

Done when Icon, Panel, Divider, Button, Switch and Collapsible match their design pages.

| ID  | Ticket                                                                                              | Size | Blocked by     |
| --- | --------------------------------------------------------------------------------------------------- | ---- | -------------- |
| 09  | [Icon for any icon set, Panel and Divider](v0.1/09-icon-panel-divider.md)                           | s    | 02, 04         |
| 08  | [Button: intents, variants, sizes](v0.1/08-button-complete.md)                                      | s    | 02, 03, 04, 09 |
| 10  | [Switch: the first Ark component and the prop/parts pattern](v0.1/10-switch-first-ark-component.md) | m    | 08             |
| 14  | [Collapsible](v0.1/14-collapsible.md)                                                               | s    | 10             |

## 3. Docs site

Done when the site runs, with Button as the first full page.

| ID      | Ticket                                                                                                 | Size | Blocked by          |
| ------- | ------------------------------------------------------------------------------------------------------ | ---- | ------------------- |
| docs 02 | [Docs site: layout, sidebar and navigation](docs-site/02-site-shell.md)                                | m    | docs 01, 09, 10, 14 |
| docs 06 | [Docs site: live examples with their code](docs-site/06-live-examples.md)                              | m    | docs 02             |
| docs 03 | [Docs site: generated props, parts and variables](docs-site/03-generated-reference.md)                 | m    | docs 02             |
| docs 07 | [Docs site: finished Button page and getting started](docs-site/07-button-page-and-getting-started.md) | s    | docs 03, docs 06    |

## 4. Remaining components

Done when Slider, Tooltip and Menu match their design pages, and each has a docs page.

| ID  | Ticket                                                                             | Size | Blocked by  |
| --- | ---------------------------------------------------------------------------------- | ---- | ----------- |
| 11  | [Slider: single and range](v0.1/11-slider.md)                                      | m    | 10, docs 07 |
| 12  | [OrioleProvider portal target and Tooltip](v0.1/12-oriole-provider-and-tooltip.md) | m    | 10, docs 07 |
| 13  | [Menu](v0.1/13-menu.md)                                                            | m    | 12, docs 07 |

## 5. v0.1.0 release

Done when Oriole installs from npm and the docs site is online.

| ID      | Ticket                                                                                                    | Size | Blocked by          |
| ------- | --------------------------------------------------------------------------------------------------------- | ---- | ------------------- |
| 07      | [Keep the browser support floor current automatically](v0.1/07-browser-floor-automation.md)               | m    | 02                  |
| 17      | [Release pipeline](v0.1/17-release-pipeline.md)                                                           | m    | 02                  |
| docs 04 | [Docs pages for the first components and the token reference](docs-site/04-remaining-pages-and-tokens.md) | m    | docs 07, 11, 13, 14 |
| docs 05 | [Docs site: Markdown for agents, offline zip and hosting](docs-site/05-llms-zip-and-deploy.md)            | m    | docs 04, 17         |

## Later

Not in a milestone yet.

| ID  | Ticket                                                                                          | Size | Blocked by |
| --- | ----------------------------------------------------------------------------------------------- | ---- | ---------- |
| 05  | [Token name object, readToken, readColor and watchTokens](v0.1/05-readtoken-and-typed-names.md) | s    | nothing    |
| 06  | [Tailwind v4 theme](v0.1/06-tailwind-v4-theme.md)                                               | s    | 03, 04     |
| 16  | [Tokens reference story](v0.1/16-tokens-reference-story.md)                                     | s    | 02, 03, 04 |
| 19  | [@patapsco/icons: Oriole's own icon set as a package](v0.1/19-icons-package.md)                 | m    | 09         |

## Done

01 (tokens pipeline) and 18 (TypeScript 6, since replaced by 7.1 in ADR 0001). 15 was replaced by the docs site tickets.

## Filing issues

`node scripts/file-tickets.mjs 1 2` previews milestones 1 and 2. Add `--create` to file them on GitHub. If you change a ticket file after filing it, `--update` previews the changed issues and `--update --create` rewrites them, replacing any edits made on GitHub. Once work on a milestone starts, delete its ticket files and its table above: from then on, the issues are the source of truth.

## Not ticketed yet

v0.2, listed in the [Oriole spec](../specs/2026-12-11-oriole.md) under Component scope. It includes Banner, Flex, AppShell with both layouts, and the animated Progress.
