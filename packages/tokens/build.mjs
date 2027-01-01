import { cp, mkdir, readFile, writeFile } from 'node:fs/promises'
import StyleDictionary from 'style-dictionary'
import { validateColors } from './validate-color.mjs'

const { $extensions } = JSON.parse(await readFile('tokens/semantic-color.json', 'utf8'))
const colorChecks = $extensions['com.patapsco.color-checks']

async function formatCss(source, selector, theme) {
  // DTCG has no CSS keyword type. Keep these values in metadata until CSS output.
  const cssKeywords = await Promise.all(
    source.map(async (file) => {
      const { $extensions } = JSON.parse(await readFile(file, 'utf8'))
      return Object.entries($extensions?.['com.patapsco.css-keywords'] ?? {}).map(
        ([name, value]) => [name, { $value: value }],
      )
    }),
  )
  const dictionary = new StyleDictionary({
    source,
    tokens: Object.fromEntries(cssKeywords.flat()),
    usesDtcg: true,
    log: { verbosity: 'silent' },
    platforms: {
      css: {
        prefix: 'ptp',
        transforms: [
          'name/kebab',
          'color/hex',
          'size/px',
          'fontFamily/css',
          'time/seconds',
          'cubicBezier/css',
          'shadow/css/shorthand',
        ],
        files: [
          {
            format: 'css/variables',
            options: { selector, outputReferences: true, showFileHeader: false },
          },
        ],
      },
    },
  })
  let colorNames = new Set()
  if (theme) {
    const { allTokens } = await dictionary.getPlatformTokens('css')
    colorNames = validateColors(theme, allTokens, colorChecks)
  }
  const [{ output }] = await dictionary.formatPlatform('css')
  return { css: output.trim(), colorNames }
}

// Emit each theme independently so either theme can reset the other in a subtree.
const [reducedMotion, dark, light, ...rest] = await Promise.all([
  formatCss(['tokens/motion-reduced.json'], ':root'),
  formatCss(
    ['tokens/scales-dark.json', 'tokens/semantic-color.json'],
    ':root, [data-ptp-theme="dark"]',
    'dark',
  ),
  formatCss(
    ['tokens/scales-light.json', 'tokens/semantic-color.json'],
    '[data-ptp-theme="light"]',
    'light',
  ),
  formatCss(['tokens/data-color.json'], ':root'),
  formatCss(['tokens/scales-shared.json'], ':root'),
  formatCss(['tokens/density-compact.json'], ':root, [data-ptp-density="compact"]'),
  formatCss(['tokens/density-comfortable.json'], '[data-ptp-density="comfortable"]'),
])
for (const name of new Set([...dark.colorNames, ...light.colorNames])) {
  const inDark = dark.colorNames.has(name)
  if (inDark !== light.colorNames.has(name)) {
    throw new Error(`${inDark ? 'light' : 'dark'}: missing semantic color token ${name}`)
  }
}
const css = [dark, light, ...rest].map((block) => block.css)
css.push(`@media (prefers-reduced-motion: reduce) {\n${reducedMotion.css.replace(/^/gm, '  ')}\n}`)
css.push((await readFile(new URL('./fonts/fallback.css', import.meta.url), 'utf8')).trim())
await mkdir('dist', { recursive: true })
await writeFile('dist/tokens.css', `${css.join('\n\n')}\n`)
await Promise.all([
  cp(new URL('./fonts/fonts.css', import.meta.url), 'dist/fonts.css'),
  cp(new URL('./fonts/woff2/', import.meta.url), 'dist/woff2', { recursive: true }),
])
