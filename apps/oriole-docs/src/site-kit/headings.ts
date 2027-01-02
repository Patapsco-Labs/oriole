// Headings of the routed article: collect them in one DOM pass after the
// article commits, assign stable ids to headings that don't author their own
// and hand the layout a list it can render as "On this page". Authored ids
// (such as `#props` on the Button page) always win: they are reserved before
// any generated id is given out, and only the first duplicate survives — a
// later heading with the same explicit id is reassigned.

/** One article heading ready for a fragment link. */
export interface Heading {
  /** The element's final `id`, used as the fragment target. */
  readonly id: string
  /** The heading's text content. */
  readonly text: string
  /** Heading depth: 1–6. */
  readonly level: number
}

function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .normalize('NFKC')
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-|-$/g, '') || 'section'
  )
}

/**
 * Read `article`'s h1–h6, giving every heading a stable id. Run after the
 * article commits; returns the headings in document order.
 */
export function articleHeadings(article: HTMLElement): Heading[] {
  const elements = [...article.querySelectorAll<HTMLElement>('h1,h2,h3,h4,h5,h6')]
  const reserved = new Set(elements.map((el) => el.id).filter(Boolean))
  const assigned = new Set<string>()
  const headings: Heading[] = []
  for (const el of elements) {
    let id = el.id
    if (id === '' || assigned.has(id)) {
      const base = slugify(el.textContent ?? '')
      id = base
      for (let n = 2; reserved.has(id) || assigned.has(id); n += 1) id = `${base}-${n}`
      el.id = id
    }
    assigned.add(id)
    headings.push({ id, text: el.textContent ?? '', level: Number(el.tagName.slice(1)) })
  }
  return headings
}
