import { mkdir, readFile, writeFile } from 'node:fs/promises'
import StyleDictionary from 'style-dictionary'
import { validateColors } from './validate-color.mjs'

const { $extensions } = JSON.parse(await readFile('tokens/semantic-color.json', 'utf8'))
const colorChecks = $extensions['com.patapsco.color-checks']

async function formatCss(source, selector, theme) {
  const dictionary = new StyleDictionary({
    source,
    usesDtcg: true,
    log: { verbosity: 'silent' },
    platforms: {
      css: {
        prefix: 'ptp',
        transforms: ['name/kebab', 'color/hex', 'size/px'],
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
const [dark, light, ...rest] = await Promise.all([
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
await mkdir('dist', { recursive: true })
await writeFile('dist/tokens.css', `${css.join('\n\n')}\n`)
