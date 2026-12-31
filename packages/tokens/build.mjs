import { mkdir, writeFile } from 'node:fs/promises'
import StyleDictionary from 'style-dictionary'

async function formatCss(source, selector) {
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
  const [{ output }] = await dictionary.formatPlatform('css')
  return output.trim()
}

// Emit each theme independently so either theme can reset the other in a subtree.
const css = await Promise.all([
  formatCss(
    ['tokens/scales-dark.json', 'tokens/semantic-color.json'],
    ':root, [data-ptp-theme="dark"]',
  ),
  formatCss(['tokens/scales-light.json', 'tokens/semantic-color.json'], '[data-ptp-theme="light"]'),
  formatCss(['tokens/density-compact.json'], ':root, [data-ptp-density="compact"]'),
  formatCss(['tokens/density-comfortable.json'], '[data-ptp-density="comfortable"]'),
])
await mkdir('dist', { recursive: true })
await writeFile('dist/tokens.css', `${css.join('\n\n')}\n`)
