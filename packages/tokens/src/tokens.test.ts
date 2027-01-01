import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = readFileSync(new URL('../dist/tokens.css', import.meta.url), 'utf8')
const designCss = readFileSync(new URL('../../../docs/design/tokens.css', import.meta.url), 'utf8')

function rulesFor(css: string) {
  return [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(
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
}

// The simple parser above can't see inside nested blocks, so the reduced-motion
// media rule's own :root would merge into the regular :root tokens.
const [sheetCss, reducedMotionCss = ''] = css.split('@media (prefers-reduced-motion: reduce)')
const [designSheetCss] = designCss.split('@media (prefers-reduced-motion: reduce)')
const rules = rulesFor(sheetCss)
const designRules = rulesFor(designSheetCss)

function tokensIn(ruleList: ReturnType<typeof rulesFor>, ...selectors: string[]) {
  return new Map(
    ruleList
      .filter((rule) => selectors.some((selector) => rule.selectors.includes(selector)))
      .flatMap((rule) => [...rule.tokens]),
  )
}

function tokensFor(...selectors: string[]) {
  return tokensIn(rules, ...selectors)
}

const scaleTokens = ['sand', 'river', 'green', 'amber', 'red'].flatMap((scale) =>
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
  [':root', '24px', '30px', '24px', '40px'],
  ['[data-ptp-density="compact"]', '24px', '30px', '24px', '40px'],
  ['[data-ptp-density="comfortable"]', '30px', '40px', '30px', '50px'],
])('density %s', (selector, md, lg, row, navbar) => {
  it(`sets --ptp-control-height-md to ${md}`, () => {
    expect(tokensFor(selector).get('--ptp-control-height-md')).toBe(md)
  })

  it('sets the lg control, row and navbar heights', () => {
    const tokens = tokensFor(selector)
    expect(tokens.get('--ptp-control-height-lg')).toBe(lg)
    expect(tokens.get('--ptp-row-height')).toBe(row)
    expect(tokens.get('--ptp-navbar-height')).toBe(navbar)
  })

  it('keeps all interactive size tokens at least 24px', () => {
    const targets = [...tokensFor(selector)].filter(([name]) =>
      /^--ptp-(?:control-height-|row-height$|navbar-height$)/.test(name),
    )
    expect(targets.map(([name]) => name)).toEqual(
      expect.arrayContaining([
        '--ptp-control-height-md',
        '--ptp-control-height-lg',
        '--ptp-row-height',
        '--ptp-navbar-height',
      ]),
    )
    for (const [name, value] of targets) {
      expect(value, name).toMatch(/^\d+(?:\.\d+)?px$/)
      expect(Number.parseFloat(value), name).toBeGreaterThanOrEqual(24)
    }
    expect(tokensFor(selector).has('--ptp-control-height-sm')).toBe(false)
  })
})

describe('shared scales on :root', () => {
  const tokens = tokensFor(':root')

  it('sets --ptp-space to the 4px base', () => {
    expect(tokens.get('--ptp-space')).toBe('4px')
  })

  it.each(Array.from({ length: 12 }, (_, index) => index + 1))(
    'sets --ptp-space-%i to 4 times the step in px',
    (step) => {
      expect(tokens.get(`--ptp-space-${step}`)).toBe(`${4 * step}px`)
    },
  )

  it.each([
    ['--ptp-font-ui', `'IBM Plex Sans', 'IBM Plex Sans Fallback', system-ui, sans-serif`],
    ['--ptp-font-mono', `'IBM Plex Mono', 'IBM Plex Mono Fallback', ui-monospace, monospace`],
    ['--ptp-font-numeric', 'tabular-nums'],
    ['--ptp-text-sm', '12px'],
    ['--ptp-text-md', '14px'],
    ['--ptp-text-lg', '16px'],
    ['--ptp-line-height', '1.28581'],
    ['--ptp-icon-size', '16px'],
    ['--ptp-icon-size-lg', '20px'],
    ['--ptp-radius', '4px'],
    ['--ptp-radius-full', '9999px'],
    ['--ptp-border-width', '1px'],
    // The time/seconds transform writes the 100ms duration in seconds.
    ['--ptp-duration', '0.1s'],
    ['--ptp-z-dropdown', '10'],
    ['--ptp-z-sticky', '20'],
    ['--ptp-z-overlay', '30'],
    ['--ptp-z-popover', '40'],
    ['--ptp-z-toast', '50'],
    ['--ptp-z-banner', '60'],
  ])('sets %s to %s', (name, value) => {
    expect(tokens.get(name)).toBe(value)
  })

  it('sets the eased curve', () => {
    expect(tokens.get('--ptp-ease')?.replace(/\s+/g, '')).toBe('cubic-bezier(0.4,1,0.75,0.9)')
  })
})

it('zeroes motion under prefers-reduced-motion', () => {
  expect(reducedMotionCss).toMatch(/^\s*\{\s*:root\s*\{\s*--ptp-duration:\s*0s;\s*\}\s*\}/)
})

// The design sheet writes shadows as `0 1px 3px rgb(0 0 0 / 40%)`; the shadow
// transform writes `0px 1px 3px 0px rgb(0% 0% 0% / 0.4)`. Normalize both to
// [offsetX, offsetY, blur, spread, hex8] so the comparison is exact.
function shadowParts(value: string) {
  const colorMatch = /rgb\(([^)]*)\)/.exec(value)
  const offsets = value
    .replace(/rgb\([^)]*\)/, '')
    .trim()
    .split(/\s+/)
    .map((part) => Number.parseFloat(part))
  while (offsets.length < 4) {
    offsets.push(0)
  }
  const [channels = '', alpha = '1'] = colorMatch?.[1]?.split('/').map((part) => part.trim()) ?? []
  const channel = (part: string) =>
    Math.round(part.endsWith('%') ? (Number.parseFloat(part) / 100) * 255 : Number.parseFloat(part))
  const alphaValue = alpha.endsWith('%') ? Number.parseFloat(alpha) / 100 : Number.parseFloat(alpha)
  const hex = (n: number) => n.toString(16).padStart(2, '0')
  return [
    ...offsets.slice(0, 4),
    `#${channels.split(/\s+/).map(channel).map(hex).join('')}${hex(Math.round(alphaValue * 255))}`,
  ]
}

describe.each([
  ['dark', ':root', '[data-ptp-theme="dark"]'],
  ['light', '[data-ptp-theme="light"]', '[data-ptp-theme="light"]'],
])('elevation in the %s theme', (_theme, builtSelector, designSelector) => {
  const built = tokensFor(builtSelector)
  const design = tokensIn(designRules, designSelector)

  it('has a literal none at level 0', () => {
    expect(built.get('--ptp-elevation-0')).toBe('none')
  })

  it.each([1, 2, 3, 4])('matches the design sheet at level %i', (level) => {
    const name = `--ptp-elevation-${level}`
    expect(built.get(name), name).toBeDefined()
    expect(shadowParts(built.get(name) ?? '')).toEqual(shadowParts(design.get(name) ?? ''))
  })
})

const colorVar = /^--ptp-(?:color-|data-|(?:sand|river|green|amber|red)-)/
// The design sheet spells the translucent scrims as rgb(); the build emits the same colors as hex8.
const scrimHex = new Map([
  ['rgb(0 0 0 / 60%)', '#00000099'],
  ['rgb(43 37 30 / 40%)', '#2b251e66'],
])

function dataTokens(tokens: Map<string, string>) {
  return [...tokens].filter(([name]) => name.startsWith('--ptp-data-'))
}

const designData = dataTokens(tokensIn(designRules, ':root'))

describe.each([
  ['dark', '[data-ptp-theme="dark"]'],
  ['light', '[data-ptp-theme="light"]'],
])('%s theme matches the design sheet', (_theme, selector) => {
  const expected = new Map(
    [...tokensIn(designRules, selector), ...designData].filter(([name]) => colorVar.test(name)),
  )
  const built = new Map([...tokensFor(selector), ...dataTokens(tokensFor(':root'))])
  it.each([...expected])('%s', (name, value) => {
    const reference = name === '--ptp-color-scrim' ? (scrimHex.get(value) ?? value) : value
    expect(built.get(name), name).toBe(reference)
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
