---
title: Docs site: live examples with their code
labels: size:m,area:oriole,ready-for-agent
blocked_by: 02
milestone: 3
---

## Parent

Spec: Oriole docs site (docs/specs/2026-12-22-oriole-docs.md): {{spec:oriole-docs}}

## What to build

Examples a reader can try, with the code that produced them and a Copy button. The Button page uses them first.

## Design

Page: [`docs/design/docs-site.html`](../../design/docs-site.html) · Picture: [`docs-site.png`](../../design/img/docs-site.png) · How to use them: [`docs/design/README.md`](../../design/README.md)

Each example is a Panel: the live result on top, a line, then the code with a Copy button.

## How examples are written

Stories made for testing often take `args`, track calls or show every state at once, so their source doesn't make a good example. Examples are short stories of their own, in `<component>.examples.stories.tsx` beside the component, written the way an app would write them.

## Acceptance criteria

- [ ] An MDX page shows an example by naming its story. The build fails, naming the page and story, if the story doesn't exist
- [ ] The code shown is taken from the story's source with a real parser, and includes the imports a reader needs, such as `import { Button } from '@patapsco/oriole/button'`. It contains no Storybook code, `args` or local file paths
- [ ] The build fails with a clear message if an example uses something the page can't show, such as `args` or a helper from another file
- [ ] Every shown snippet type-checks by itself against the built `@patapsco/oriole` package
- [ ] Code is highlighted at build time with colors from Oriole's tokens, so it follows the theme and passes contrast in both. No highlighter ships to the browser
- [ ] Copy puts exactly the shown code on the clipboard and says “Copied” to screen readers as well as on screen. It also works on a plain `http` address, where `navigator.clipboard` doesn't exist, because offline copies are often served that way
- [ ] Each example sits in its own `OrioleProvider`. v0.1 ticket 12 later points its portal target inside the example
- [ ] Examples load after the page's text, with their space reserved so nothing jumps. The code is readable while the live part loads, and if the live part fails
- [ ] Code blocks scroll sideways inside their own box, and can be scrolled from the keyboard
- [ ] Unit tests cover the code extraction. Site tests check that an example works, follows the theme switch, and that Copy matches the code shown
- [ ] Looks like the design page in dark and light, compact and comfortable; any difference is explained in the PR
