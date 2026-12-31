import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = readFileSync(new URL('../dist/tokens.css', import.meta.url), 'utf8')

const rules = [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(
  ([, selectors = '', block = '']) => ({
    selectors: selectors.trim().split(/\s*,\s*/),
    tokens: new Map(
      [...block.matchAll(/(--ptp-[\w-]+):\s*([^;]+);/g)].map(([, name = '', value = '']) => [
        name,
        value.trim(),
      ]),
    ),
  }),
)

function tokensFor(...selectors: string[]) {
  return new Map(
    rules
      .filter((rule) => selectors.some((selector) => rule.selectors.includes(selector)))
      .flatMap((rule) => [...rule.tokens]),
  )
}

const scaleTokens = ['sand', 'river'].flatMap((scale) =>
  Array.from({ length: 12 }, (_, index) => `--ptp-${scale}-${index + 1}`),
)

describe.each([':root', '[data-ptp-theme="dark"]', '[data-ptp-theme="light"]'])(
  'theme %s',
  (selector) => {
    const tokens = tokensFor(selector)

    it.each(scaleTokens)('defines %s as a hex color', (name) => {
      expect(tokens.get(name)).toMatch(/^#[0-9a-f]{6}$/)
    })

    it.each([
      ['bg', 'sand-1'],
      ['surface', 'sand-2'],
      ['text', 'sand-12'],
      ['text-muted', 'sand-11'],
      ['border', 'sand-7'],
      ['primary-solid', 'river-9'],
    ])('resolves --ptp-color-%s through the scales', (name, step) => {
      expect(tokens.get(`--ptp-color-${name}`)).toBe(`var(--ptp-${step})`)
    })

    it('uses white text on the primary solid', () => {
      expect(tokens.get('--ptp-color-primary-on-solid')).toBe('#ffffff')
    })
  },
)

describe.each([
  [':root', '24px'],
  ['[data-ptp-density="compact"]', '24px'],
  ['[data-ptp-density="comfortable"]', '30px'],
])('density %s', (selector, height) => {
  it(`sets --ptp-control-height-md to ${height}`, () => {
    expect(tokensFor(selector).get('--ptp-control-height-md')).toBe(height)
  })
})

it('light theme primitives differ from dark', () => {
  const dark = tokensFor('[data-ptp-theme="dark"]')
  const light = tokensFor('[data-ptp-theme="light"]')
  for (const name of ['--ptp-sand-1', '--ptp-river-9']) {
    expect(light.get(name)).not.toBe(dark.get(name))
  }
})

it(':root defaults to the dark theme', () => {
  const root = tokensFor(':root')
  const dark = tokensFor('[data-ptp-theme="dark"]')
  for (const name of ['--ptp-sand-1', '--ptp-river-9']) {
    expect(root.get(name)).toBe(dark.get(name))
  }
})

it('honors explicit light and comfortable attributes on the root', () => {
  const lightSelector = '[data-ptp-theme="light"]'
  const comfortableSelector = '[data-ptp-density="comfortable"]'
  const root = tokensFor(':root', lightSelector, comfortableSelector)
  expect(root.get('--ptp-sand-1')).toBe(tokensFor(lightSelector).get('--ptp-sand-1'))
  expect(root.get('--ptp-control-height-md')).toBe('30px')
})
