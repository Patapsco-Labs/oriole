import { compile } from '@mdx-js/mdx'
import remarkGfm from 'remark-gfm'
import { expect, it } from 'vitest'
import { mdxTags } from '../src/site-kit/mdx-tags'

// Every markdown construct MDX + remark-gfm can turn into an HTML element:
// six headings, a thematic break, a hard break, an image, a blockquote, a
// paragraph, a code fence, inline code, unordered and ordered lists, a task
// list, strikethrough, emphasis, strong, a link, footnotes and a table.
const fixture = `# One

## Two

### Three

#### Four

##### Five

###### Six

A paragraph with **strong**, *emphasis*, ~~struck~~, \`inline code\` and
[a link](https://example.com).[^note]

[^note]: A footnote.

> A quote.

---

Hard${'  '}
break.

![alt text](image.png)

\`\`\`tsx
const fenced = true
\`\`\`

- item
- [ ] task

1. first
2. second

| Name | Value |
| ---- | ----- |
| a    | 1     |

<div data-authored />

Paragraph.
`

it('maps every HTML tag MDX emits to a component', async () => {
  const js = String(await compile(fixture, { jsx: true, remarkPlugins: [remarkGfm] }))
  const tags = new Set<string>()
  for (const match of js.matchAll(/\b([a-z][a-z0-9]*):\s*"\1"/g)) {
    const tag = match[1]
    if (tag) tags.add(tag)
  }

  // The fixture must have exercised GFM constructs, not just core markdown.
  expect(tags).toContain('section')
  expect(tags).toContain('input')
  expect(tags).toContain('th')

  // Authored JSX is compiled directly, not looked up in the component map.
  expect(js).toContain('<div')
  expect(tags).not.toContain('div')

  for (const tag of tags) {
    expect(mdxTags).toHaveProperty(tag)
    expect(mdxTags[tag as keyof typeof mdxTags]).toBeTypeOf('function')
  }
})
