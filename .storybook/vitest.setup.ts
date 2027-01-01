import { beforeAll } from 'vitest'
import preview from './preview'

// definePreview() already assigns preview.composed to globalThis.globalProjectAnnotations;
// registering its beforeAll hook applies the renderer's mount for portable story runs.
beforeAll(preview.composed.beforeAll)
