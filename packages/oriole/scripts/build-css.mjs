import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import browserslist from 'browserslist'
import { browserslistToTargets, transform } from 'lightningcss'

const components = ['button', 'collapsible', 'divider', 'icon', 'panel', 'switch']
// Standalone sheets a component needs inlined before its own CSS, since an app
// may import only e.g. `button.css`. The combined bundle concatenates each
// source once, so nothing is duplicated there.
const styleDependencies = new Map([
  ['button', ['icon']],
  ['collapsible', ['icon']],
])
const root = fileURLToPath(new URL('..', import.meta.url))
const targets = browserslistToTargets(browserslist(undefined, { path: root }))

mkdirSync(join(root, 'dist'), { recursive: true })

const sources = new Map(
  components.map((name) => [name, readFileSync(join(root, 'src', name, `${name}.css`))]),
)

for (const [name, code] of sources) {
  const dependencies = styleDependencies.get(name) ?? []
  const input = Buffer.concat([
    ...dependencies.flatMap((dependency) => [sources.get(dependency), Buffer.from('\n')]),
    code,
  ])
  const { code: out } = transform({ filename: `${name}.css`, code: input, targets })
  writeFileSync(join(root, 'dist', `${name}.css`), out)
}

const combined = Buffer.concat([...sources.values()].flatMap((code) => [code, Buffer.from('\n')]))
const { code: bundle } = transform({ filename: 'styles.css', code: combined, targets })
writeFileSync(join(root, 'dist', 'styles.css'), bundle)
