import { readdirSync, readFileSync } from 'node:fs'
import { switchAnatomy } from '@ark-ui/solid/anatomy'
import { type Selector, transform } from 'lightningcss'
import { describe, expect, it } from 'vitest'
import { arkPartAttributes } from './ark-part-attributes'

const src = new URL('../src/', import.meta.url)

// Every [data-scope][data-part] pair Oriole's CSS may use, from each
// component's anatomy list.
const knownParts = new Set<string>()
const componentDirs = readdirSync(src, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && entry.name !== 'internal')
  .map((entry) => entry.name)
for (const name of componentDirs) {
  const { parts } = (await import(`../src/${name}/anatomy.ts`)) as {
    parts: Record<string, { 'data-scope': string; 'data-part': string }>
  }
  for (const part of Object.values(parts)) {
    knownParts.add(`${part['data-scope']}/${part['data-part']}`)
  }
}

/**
 * Inspect one selector: a `data-scope`/`data-part` pair must form a declared
 * part within one compound (combinators reset the pair), and no attribute
 * selector may use one of Ark's part attributes, whatever its operator.
 * Nested selector lists (`:is()`, `:has()`, `of`, …) recurse.
 */
function inspectSelector(selector: Selector, issues: string[]): void {
  let scopes: string[] = []
  let parts: string[] = []
  const finishCompound = () => {
    for (const scope of scopes) {
      for (const part of parts) {
        if (!knownParts.has(`${scope}/${part}`)) {
          issues.push(`Unknown Oriole part: ${scope}/${part}`)
        }
      }
    }
    for (const scope of scopes) {
      if (parts.length === 0) issues.push(`Oriole data-scope="${scope}" without data-part`)
    }
    for (const part of parts) {
      if (scopes.length === 0) issues.push(`Oriole data-part="${part}" without data-scope`)
    }
    scopes = []
    parts = []
  }

  for (const component of selector) {
    if (component.type === 'combinator') {
      finishCompound()
      continue
    }
    if (component.type === 'attribute') {
      const name = component.name.toLowerCase()
      if (arkPartAttributes.has(name)) {
        issues.push(`Ark part attribute: ${name}`)
      }
      if (component.operation?.operator === 'equal') {
        if (name === 'data-scope') scopes.push(component.operation.value)
        if (name === 'data-part') parts.push(component.operation.value)
      } else if (name === 'data-scope' || name === 'data-part') {
        issues.push(`Unverifiable Oriole part selector: [${name}]`)
      }
      continue
    }
    if (component.type === 'pseudo-class') {
      const nested = 'selectors' in component ? component.selectors : undefined
      if (nested && nested.length > 0) {
        // :is()/:not()/:has()/… carry Selector[]; :host() carries one Selector.
        const list = Array.isArray(nested[0]) ? (nested as Selector[]) : [nested as Selector]
        for (const inner of list) inspectSelector(inner, issues)
      }
      const of = 'of' in component ? component.of : undefined
      if (of) for (const inner of of) inspectSelector(inner, issues)
    }
    // Pseudo-elements like ::slotted() and some pseudo-classes carry their
    // inner selector on `selector` instead of the `selectors` list above.
    if ('selector' in component) inspectSelector(component.selector, issues)
  }
  finishCompound()
}

function lintSource(code: string): string[] {
  const issues: string[] = []
  transform({
    filename: 'styles.css',
    code: Buffer.from(code),
    visitor: {
      Selector: (selector) => inspectSelector(selector, issues),
    },
  })
  return issues
}

describe('styling contract', () => {
  it('uses only declared Oriole parts and no Ark part attributes', () => {
    const issues: string[] = []
    const cssFiles = readdirSync(src, { withFileTypes: true, recursive: true })
      .filter((entry) => entry.isFile() && entry.name.endsWith('.css'))
      .map((entry) => `${entry.parentPath}/${entry.name}`)
    expect(cssFiles.length).toBeGreaterThan(0)

    for (const file of cssFiles) {
      const relative = file.slice(src.pathname.length)
      for (const issue of lintSource(readFileSync(file, 'utf8'))) {
        issues.push(`${relative}: ${issue}`)
      }
    }
    expect(issues).toEqual([])
  })

  it('accepts a declared part pair, quoted or not, in any compound', () => {
    expect(lintSource('[data-scope="switch"][data-part="thumb"] { color: red }')).toEqual([])
    expect(lintSource('[data-part=thumb][data-scope=switch] { color: red }')).toEqual([])
    expect(
      lintSource(
        '[data-scope="switch"][data-part="control"] [data-scope="switch"][data-part="thumb"] { color: red }',
      ),
    ).toEqual([])
  })

  it('rejects an undeclared part pair and names it', () => {
    expect(lintSource('[data-scope="switch"][data-part="thmb"] { color: red }')).toEqual([
      'Unknown Oriole part: switch/thmb',
    ])
  })

  it('rejects Ark part attributes, including inside pseudo-class selector lists', () => {
    const rootAttr = switchAnatomy.build().root.attr
    expect(lintSource(`:is([${rootAttr}]) { color: red }`)).toEqual([
      `Ark part attribute: ${rootAttr}`,
    ])
    expect(lintSource(`[${rootAttr}="x"] { color: red }`)).toEqual([
      `Ark part attribute: ${rootAttr}`,
    ])
    expect(lintSource(`::slotted([${rootAttr}]) { color: red }`)).toEqual([
      `Ark part attribute: ${rootAttr}`,
    ])
  })

  it('rejects a lone data-scope or data-part', () => {
    expect(lintSource('[data-scope="switch"] [data-part="thumb"] { color: red }')).toEqual([
      'Oriole data-scope="switch" without data-part',
      'Oriole data-part="thumb" without data-scope',
    ])
  })
})
