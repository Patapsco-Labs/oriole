import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import browserslist from 'browserslist'
import { browserslistToTargets, transform } from 'lightningcss'

const components = ['button', 'divider', 'icon', 'panel']
const root = fileURLToPath(new URL('..', import.meta.url))
const targets = browserslistToTargets(browserslist(undefined, { path: root }))

mkdirSync(join(root, 'dist'), { recursive: true })

const sources = components.map((name) => ({
  name,
  code: readFileSync(join(root, 'src', name, `${name}.css`)),
}))

for (const { name, code } of sources) {
  const { code: out } = transform({ filename: `${name}.css`, code, targets })
  writeFileSync(join(root, 'dist', `${name}.css`), out)
}

const combined = Buffer.concat(sources.map(({ code }) => Buffer.concat([code, Buffer.from('\n')])))
const { code: bundle } = transform({ filename: 'styles.css', code: combined, targets })
writeFileSync(join(root, 'dist', 'styles.css'), bundle)
