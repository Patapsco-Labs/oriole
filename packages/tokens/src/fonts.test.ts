import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const tokensCss = readFileSync(new URL('../dist/tokens.css', import.meta.url), 'utf8')
// Read lazily: the suite must fail inside test bodies while fonts.css is missing.
const fontsCss = () => readFileSync(new URL('../dist/fonts.css', import.meta.url), 'utf8')
const fontsDir = new URL('../dist/woff2/', import.meta.url)

const families = [
  ['IBM Plex Sans', 'ibm-plex-sans', [400, 500, 600]],
  ['IBM Plex Mono', 'ibm-plex-mono', [400]],
] as const
const subsets = ['latin', 'latin-ext'] as const

function fontFaces(css: string) {
  return css.split('@font-face').slice(1)
}

describe('tokens.css', () => {
  it('loads no font or other asset over the network', () => {
    expect(tokensCss).not.toMatch(/@import|url\(|https?:\/\//)
  })

  it('declares only local fallback faces, each with metric overrides', () => {
    const faces = fontFaces(tokensCss)
    expect(faces).toHaveLength(3)
    for (const face of faces) {
      expect(face).not.toMatch(/url\(|https?:\/\//)
      expect(face).toMatch(/src:\s*local\(/)
      for (const metric of [
        'size-adjust',
        'ascent-override',
        'descent-override',
        'line-gap-override',
      ]) {
        expect(face).toMatch(new RegExp(`${metric}:\\s*[\\d.]+%`))
      }
    }
  })

  it('declares both fallback aliases and references them in the font stacks', () => {
    expect(tokensCss).toContain('font-family: "IBM Plex Sans Fallback"')
    expect(tokensCss).toContain('font-family: "IBM Plex Mono Fallback"')
    expect(tokensCss).toMatch(/--ptp-font-ui:[^;]*'IBM Plex Sans Fallback'/)
    expect(tokensCss).toMatch(/--ptp-font-mono:[^;]*'IBM Plex Mono Fallback'/)
  })
})

describe('fonts.css', () => {
  it('references only bundled woff2 assets, never the network', () => {
    const css = fontsCss()
    expect(css).not.toMatch(/@import|https?:\/\//)
    const urls = [...css.matchAll(/url\("([^"]+)"\)/g)].map(([, url = '']) => url)
    expect(urls.length).toBeGreaterThan(0)
    for (const url of urls) {
      expect(url).toMatch(/^\.\/woff2\/[\w.-]+$/)
    }
  })

  it('declares every family and weight across both subsets', () => {
    const faces = fontFaces(fontsCss())
    expect(faces).toHaveLength(8)
    const seen = faces.map((face) => [
      /font-family:\s*"([^"]+)"/.exec(face)?.[1],
      /font-weight:\s*(\d+)/.exec(face)?.[1],
      /url\("\.\/woff2\/([^"]+)"\)/.exec(face)?.[1],
    ])
    for (const [family, slug, weights] of families) {
      for (const weight of weights) {
        for (const subset of subsets) {
          const file = `${slug}-${subset}-${weight}-normal.woff2`
          expect(seen, `${family} ${weight} ${subset}`).toContainEqual([family, `${weight}`, file])
        }
      }
    }
  })

  it('gives every face swap display, normal style and a unicode range', () => {
    for (const face of fontFaces(fontsCss())) {
      expect(face).toContain('font-display: swap')
      expect(face).toContain('font-style: normal')
      expect(face).toMatch(/unicode-range:\s*U\+[0-9A-Fa-f]/)
    }
  })

  it('ships each referenced font as woff2 with the OFL notice', () => {
    const css = fontsCss()
    const files = [...css.matchAll(/url\("\.\/woff2\/([^"]+)"\)/g)].map(([, file = '']) => file)
    for (const file of files) {
      const asset = readFileSync(new URL(file, fontsDir))
      expect(asset.subarray(0, 4).toString('latin1'), file).toBe('wOF2')
    }
    expect(readFileSync(new URL('OFL.txt', fontsDir), 'utf8')).toMatch(/SIL Open Font License/i)
  })
})
