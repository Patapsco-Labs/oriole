import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import browserslist from 'browserslist'
import { browserslistToTargets, bundle, bundleAsync } from 'lightningcss'
import { componentNames } from './components.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const src = join(root, 'src')
const dist = join(root, 'dist')
const targets = browserslistToTargets(browserslist(undefined, { path: root }))

mkdirSync(dist, { recursive: true })

for (const name of componentNames) {
  const { code } = bundle({ filename: join(src, name, `${name}.css`), targets })
  writeFileSync(join(dist, `${name}.css`), code)
}

// One virtual entry lets Lightning CSS inline shared imports only once.
const filename = join(src, 'styles.css')
const imports = componentNames.map((name) => `@import "./${name}/${name}.css";`).join('\n')
const { code } = await bundleAsync({
  filename,
  targets,
  resolver: {
    read: (file) => (file === filename ? imports : readFileSync(file, 'utf8')),
  },
})
writeFileSync(join(dist, 'styles.css'), code)
