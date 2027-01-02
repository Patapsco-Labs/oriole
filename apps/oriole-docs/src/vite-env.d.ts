/// <reference types="vite/client" />

declare module 'virtual:docs-pages' {
  import type { Page } from './site-kit/pages'

  /** The pages `readPages` discovered under the pages directory, as JSON. */
  const pages: readonly Page[]
  export default pages
}

declare module 'virtual:docs-reference/*' {
  import type { JSX } from 'solid-js'

  /** One component's generated reference, rendered as a no-props component. */
  const Reference: () => JSX.Element
  export default Reference
}
