import { defineParts } from '../internal/define-parts'

/** Styling attributes for Collapsible's anatomy list. */
export const parts = defineParts('collapsible', ['root', 'trigger', 'indicator', 'content'])

/**
 * The data attributes each part renders, beyond its implicit `data-scope`
 * and `data-part` — the state attributes Zag exposes on every part; Ark's
 * incidental internals are omitted. Read by the docs site's generated
 * reference.
 */
export const partDataAttributes = {
  root: ['data-state', 'data-disabled'],
  trigger: ['data-state', 'data-disabled'],
  indicator: ['data-state', 'data-disabled'],
  content: ['data-state', 'data-disabled'],
} as const satisfies Record<keyof typeof parts, readonly string[]>
