// The frontmatter strip recognizes page files by id spelling, not by host
// filesystem: Vite normalizes ids to forward slashes on Windows, and a query
// suffix (`?raw`) still names the same file — while a sibling directory that
// merely shares the `pages` name must stay out.
import { resolve } from 'node:path'
import { expect, it } from 'vitest'
import { docsPages } from '../src/site-kit/pages-plugin'

// `resolve` performs the same normalization docsPages applies to its
// directory option, so the simulated ids match what the plugin compares on
// this host — whatever the host's native separator is.
const directory = resolve('C:/repo/src/pages')

const transform = docsPages({
  directory,
  pagesHost: 'example.com',
  pagesBase: '/docs/',
}).find((plugin) => plugin.name === 'docs-pages-frontmatter')?.transform
const handler = typeof transform === 'function' ? transform : transform?.handler
if (!handler) throw new Error('docs-pages-frontmatter plugin has no transform hook')

const source = '---\ntitle: Page\ncategory: Scratch\norder: 1\n---\n\n# Page\n'

// The hook never reads `this`, so it applies bare — no fake plugin context.
const strip = (id: string): string | undefined =>
  Reflect.apply(handler, undefined, [source, id]) as string | undefined

const root = directory.replaceAll('\\', '/')

it.each([
  ['forward slashes', `${root}/components/button.mdx`],
  ['forward slashes and a query', `${root}/components/button.mdx?raw`],
  ['backslashes', `${root.replaceAll('/', '\\')}\\components\\button.mdx`],
  ['mixed slashes', `${root}\\components/button.mdx`],
])('strips frontmatter for an id with %s', (_name, id) => {
  const out = strip(id)
  expect(out).toContain('# Page')
  expect(out).not.toContain('title: Page')
})

it('keeps the frontmatter strip out of sibling directories and non-page files', () => {
  expect(strip(`${root}-other/components/button.mdx`)).toBeUndefined()
  expect(strip(`${root}/components/button.tsx`)).toBeUndefined()
})
