// The Oriole side of the generated reference: which components get
// `virtual:docs-reference/<Component>` modules and where their sources live.
// This file names components so `src/site-kit/` doesn't have to; it runs in
// Node only, loaded by vite.config.ts — nothing here ships to the browser.

import { fileURLToPath } from 'node:url'
import {
  partDataAttributes as buttonAttributes,
  parts as buttonParts,
} from '../../packages/oriole/src/button/anatomy'
import {
  partDataAttributes as collapsibleAttributes,
  parts as collapsibleParts,
} from '../../packages/oriole/src/collapsible/anatomy'
import type { DocsReferenceOptions } from './src/site-kit/reference-plugin'

const oriole = (path: string) =>
  fileURLToPath(new URL(`../../packages/oriole/src/${path}`, import.meta.url))

/** Components with a generated reference and the sources it is built from. */
export const referenceSources: DocsReferenceOptions = {
  optionsFile: fileURLToPath(new URL('./typedoc.json', import.meta.url)),
  components: {
    Button: {
      scope: 'button',
      nativeElement: 'button',
      entryPoints: [oriole('button/button.tsx')],
      css: oriole('button/button.css'),
      anatomy: buttonParts,
      attributes: buttonAttributes,
    },
    Collapsible: {
      scope: 'collapsible',
      nativeElement: 'div',
      entryPoints: [oriole('collapsible/collapsible.tsx')],
      css: oriole('collapsible/collapsible.css'),
      anatomy: collapsibleParts,
      attributes: collapsibleAttributes,
    },
  },
}
