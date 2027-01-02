import { useLocation } from '@solidjs/router'
import { dynamic, type JSX } from '@solidjs/web'
import { createComponent, createMemo, merge } from 'solid-js'

// MDX emits each markdown-produced element as a string in its generated
// `_components` map, which Solid cannot call ("Comp is not a function"), so
// every Markdown-generated tag must be overridden with a real component.
// `static: true` keeps a constant tag on the compiled element path: the
// rendered DOM is exactly the named element, with its native semantics.
const native = <T extends keyof JSX.IntrinsicElements>(tag: T) =>
  dynamic(() => tag, { static: true })

const Pre = native('pre')

/** A fenced code block as a labeled, focusable scroll region. */
function CodeExample(props: JSX.IntrinsicElements['pre']) {
  // Scroll regions are named and keyboard-focusable so their content can be
  // scrolled without a pointer, even though <pre> is not interactive.
  return createComponent(
    Pre,
    merge(props, { role: 'region' as const, 'aria-label': 'Code example', tabindex: 0 }),
  )
}

/**
 * Component map covering every HTML tag MDX (with remark-gfm) can emit for
 * markdown syntax: `input` for task lists, `section`/`sup` for footnotes, the
 * table family for GFM tables. Authored JSX tags are compiled directly,
 * without the map. `tests/mdx-tags.test.ts` fails if an emitted tag is
 * missing.
 */
export const mdxTags = {
  a: native('a'),
  blockquote: native('blockquote'),
  br: native('br'),
  code: native('code'),
  del: native('del'),
  em: native('em'),
  h1: native('h1'),
  h2: native('h2'),
  h3: native('h3'),
  h4: native('h4'),
  h5: native('h5'),
  h6: native('h6'),
  hr: native('hr'),
  img: native('img'),
  input: native('input'),
  li: native('li'),
  ol: native('ol'),
  p: native('p'),
  pre: CodeExample,
  section: native('section'),
  strong: native('strong'),
  sup: native('sup'),
  table: native('table'),
  tbody: native('tbody'),
  td: native('td'),
  th: native('th'),
  thead: native('thead'),
  tr: native('tr'),
  ul: native('ul'),
}

const Anchor = native('a')

/**
 * The tag map bound to one mount point: `root` is the site's resolved,
 * encoded mount URL. Markdown links authored as `/path/from/site-root/` are
 * rewritten under it, and any link whose resolved URL stays same-origin
 * inside the site root and goes to a different page carries `link`, so the
 * router (`explicitLinks`) navigates without a reload — including in-site
 * dead ends, which land on the router's catch-all. Section links, external
 * links and downloads keep native behavior; relative links keep their
 * authored href; a malformed href never breaks the page.
 */
export function createMdxTags(root: URL): typeof mdxTags {
  // Numbered per page render: sibling scroll regions need distinct names or
  // axe flags landmark-unique. RenderSite builds a fresh map per route, so
  // the count always restarts at a page's first code block.
  let codeIndex = 0
  function SiteCodeExample(props: JSX.IntrinsicElements['pre']) {
    const n = ++codeIndex
    return createComponent(
      Pre,
      merge(props, {
        role: 'region' as const,
        'aria-label': n === 1 ? 'Code example' : `Code example ${n}`,
        tabindex: 0,
      }),
    )
  }
  function SiteLink(props: JSX.IntrinsicElements['a']) {
    // `window.location` reads inside the memo would freeze whatever page the
    // transition had reached at first render — a lazy article mounts while
    // the held frame still shows the outgoing one. The router's location is
    // reactive, so the flag lands with the committed page.
    const location = useLocation()
    const target = createMemo(() => {
      const raw = props.href
      if (typeof raw !== 'string') return { href: raw, link: false }
      const rooted = raw.startsWith('/') && !raw.startsWith('//')
      const pathname = location.pathname
      let resolved: URL
      try {
        resolved = rooted
          ? new URL(raw.slice(1), root)
          : new URL(raw, `${root.origin}${pathname}${location.search}`)
      } catch {
        return { href: raw, link: false }
      }
      const rel = typeof props.rel === 'string' ? props.rel : ''
      const external = rel.split(/\s+/).includes('external')
      const link =
        resolved.origin === root.origin &&
        resolved.pathname.startsWith(root.pathname) &&
        resolved.pathname !== pathname &&
        props.download === undefined &&
        !external
      return {
        href: rooted ? resolved.pathname + resolved.search + resolved.hash : raw,
        link,
      }
    })
    return createComponent(
      Anchor,
      merge(props, {
        get href() {
          return target().href
        },
        get link() {
          return target().link || undefined
        },
      }),
    )
  }
  return { ...mdxTags, a: SiteLink, pre: SiteCodeExample }
}
