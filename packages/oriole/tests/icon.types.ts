import type { IconData } from '../src/icon'

// An icon set publishes plain data with no dependency on Oriole: a const
// assertion must already fit IconData without importing or declaring types.
const publishedIcon = [['path', { d: 'M2 2L22 22', 'stroke-width': 2 }]] as const

/** Icon data written `as const`, the shape a published icon set ships. */
export const iconData: IconData = publishedIcon
