import { readdirSync } from 'node:fs'

/** Component folder names in build order, independent of the working directory. */
export const componentNames = readdirSync(new URL('../src/', import.meta.url), {
  withFileTypes: true,
})
  .filter((entry) => entry.isDirectory() && entry.name !== 'internal')
  .map((entry) => entry.name)
  .sort()
