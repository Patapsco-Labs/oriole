import { defineParts } from '../internal/define-parts'

/** Styling attributes for Button's anatomy list. */
export const parts = defineParts('button', ['root'])

/**
 * The data attributes each part renders, beyond its implicit `data-scope`
 * and `data-part` — the styling-contract attributes Oriole applies itself,
 * not Ark's incidental internals. Read by the docs site's generated
 * reference.
 */
export const partDataAttributes = {
  root: ['data-intent', 'data-variant', 'data-size', 'data-icon-only'],
} as const satisfies Record<keyof typeof parts, readonly string[]>
