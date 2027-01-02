// Page discovery: reads the authored `.mdx` files under the pages directory
// and their frontmatter into `Page` records. Runs in Node only — the Vite
// plugin calls it at build time and for the `virtual:docs-pages` module.
import { readdirSync, readFileSync } from 'node:fs'
import { join, sep } from 'node:path'
import type { Page } from './pages'

const FRONTMATTER_KEYS = new Set(['title', 'category', 'order'])

/** What `pageSource` parsed out of one MDX source file. */
export interface PageSource {
  readonly title?: string | undefined
  readonly category?: string | undefined
  readonly order?: number | undefined
  /** The MDX body with the frontmatter block replaced by blank lines, so positions survive for source maps. */
  readonly body: string
}

/**
 * Split the constrained frontmatter block off an MDX source. The format is
 * deliberately line-based: `---`, then `key: value` lines for `title`,
 * `category` and `order`, then a closing `---`. A source without the opening
 * `---` is returned whole with no scalars; malformed blocks throw naming the
 * file.
 */
export function pageSource(source: string, filename: string): PageSource {
  const lines = source.split('\n')
  if (lines[0]?.replace(/\r$/, '') !== '---') return { body: source }
  let closing = -1
  for (let i = 1; i < lines.length; i += 1) {
    if (lines[i]?.replace(/\r$/, '') === '---') {
      closing = i
      break
    }
  }
  if (closing === -1) {
    throw new Error(`${filename}: frontmatter opens with --- but never closes`)
  }
  const fields = new Map<string, string>()
  for (const raw of lines.slice(1, closing)) {
    const line = raw.replace(/\r$/, '')
    const match = /^([a-z]+): (\S.*)$/.exec(line)
    if (!match) {
      throw new Error(`${filename}: malformed frontmatter line ${JSON.stringify(line)}`)
    }
    const [, key, value] = match
    if (key === undefined || value === undefined || !FRONTMATTER_KEYS.has(key)) {
      throw new Error(`${filename}: unknown frontmatter key ${JSON.stringify(key)}`)
    }
    fields.set(key, value)
  }
  const rawOrder = fields.get('order')
  const order = rawOrder === undefined ? undefined : Number(rawOrder)
  if (order !== undefined && !Number.isFinite(order)) {
    throw new Error(`${filename}: order must be a number, got ${JSON.stringify(rawOrder)}`)
  }
  return {
    title: fields.get('title'),
    category: fields.get('category'),
    order,
    // Blank lines where the frontmatter was keep the body's line numbers.
    body: '\n'.repeat(closing + 1) + lines.slice(closing + 1).join('\n'),
  }
}

/**
 * Read every `.mdx` file under `directory` into sorted `Page` records: the
 * file's path relative to the directory becomes the page's address
 * (`components/button.mdx` → `/components/button/`), so path segments must be
 * kebab-case. Every file must carry `title`, `category` and `order`
 * frontmatter; failures name the file.
 */
export function readPages(directory: string): Page[] {
  const entries = readdirSync(directory, { recursive: true, encoding: 'utf8' })
  const pages: Page[] = []
  for (const entry of entries) {
    if (!entry.endsWith('.mdx')) continue
    const filename = join(directory, entry)
    const slug = entry
      .split(sep)
      .join('/')
      .replace(/\.mdx$/, '')
    for (const part of slug.split('/')) {
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(part)) {
        throw new Error(
          `${filename}: page path parts must be kebab-case, got ${JSON.stringify(part)}`,
        )
      }
    }
    const parsed = pageSource(readFileSync(filename, 'utf8'), filename)
    if (parsed.title === undefined) throw new Error(`${filename}: missing required title`)
    if (parsed.category === undefined) throw new Error(`${filename}: missing required category`)
    if (parsed.order === undefined) throw new Error(`${filename}: missing required order`)
    pages.push({
      title: parsed.title,
      category: parsed.category,
      order: parsed.order,
      path: `/${slug}/`,
    })
  }
  pages.sort((a, b) => a.order - b.order || a.path.localeCompare(b.path))
  return pages
}
