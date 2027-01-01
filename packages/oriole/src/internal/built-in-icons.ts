import type { IconData, IconSource } from '../icon/icon'

// From packages/icons/svg/{chevron-right,check,loader}.svg, with the butt line
// caps Oriole draws.
const builtInIcons = {
  chevronRight: [['path', { d: 'M8.5 5L15.5 12L8.5 19', 'stroke-linecap': 'butt' }]],
  check: [['path', { d: 'M4 12.5L9.5 18L20 6.5', 'stroke-linecap': 'butt' }]],
  loader: [['path', { d: 'M12 3A9 9 0 1 1 3 12', 'stroke-linecap': 'butt' }]],
} as const satisfies Record<string, IconData>

export { builtInIcons }

/** The built-in icons Oriole's own components draw, replaceable through `OrioleProvider`. */
export type BuiltInIcons = Record<keyof typeof builtInIcons, IconSource>
