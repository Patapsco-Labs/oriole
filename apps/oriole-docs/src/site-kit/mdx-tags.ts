import { dynamic, type JSX } from '@solidjs/web'

// MDX emits each markdown-produced element as a string in its generated
// `_components` map, which Solid cannot call ("Comp is not a function"), so
// every tag must be overridden with a real component. `static: true` keeps a
// constant tag on the compiled element path: the rendered DOM is exactly the
// named element, with its native semantics.
const native = <T extends keyof JSX.IntrinsicElements>(tag: T) =>
  dynamic(() => tag, { static: true })

/**
 * Component map covering every HTML tag MDX (with remark-gfm) can emit for
 * markdown syntax: `input` for task lists, `section`/`sup` for footnotes, the
 * table family for GFM tables. Authored JSX in a page resolves through the
 * same map, so `div` is here for page-level wrappers.
 * `tests/mdx-tags.test.ts` fails if an emitted tag is missing.
 */
export const mdxTags = {
  a: native('a'),
  blockquote: native('blockquote'),
  br: native('br'),
  code: native('code'),
  del: native('del'),
  div: native('div'),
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
  pre: native('pre'),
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
