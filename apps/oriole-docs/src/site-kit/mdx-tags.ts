import { dynamic, type JSX } from '@solidjs/web'
import { createComponent, merge } from 'solid-js'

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
