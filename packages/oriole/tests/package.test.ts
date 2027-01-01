import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import manifest from '../package.json'
import builds from '../tsdown.config'

it('renders root and component exports when worker and browser are active', () => {
  const output = execFileSync(
    process.execPath,
    [
      '--conditions=worker',
      '--conditions=browser',
      '--input-type=module',
      '--eval',
      `
      import { Button } from '@patapsco/oriole'
      import { Button as SubpathButton } from '@patapsco/oriole/button'
      import { OrioleProvider } from '@patapsco/oriole/provider'
      import { OrioleProvider as RootProvider } from '@patapsco/oriole'
      import { renderToString } from '@solidjs/web'
      import { createComponent } from 'solid-js'
      if (OrioleProvider !== RootProvider) throw new Error('Provider entries must reuse the same context')
      console.log(renderToString(() => createComponent(Button, { children: 'Root entry' })))
      console.log(renderToString(() => createComponent(SubpathButton, { children: 'Subpath entry' })))
    `,
    ],
    { cwd: new URL('../', import.meta.url), encoding: 'utf8' },
  )
  // Show wraps the label in hydration markers; strip them for exact matching.
  const markup = output.replace(/<!--(?:\$|\/)-->/g, '')
  expect(markup).toMatch(/<button[^>]*>Root entry<\/button>/)
  expect(markup).toMatch(/<button[^>]*>Subpath entry<\/button>/)
})

const componentNames = readdirSync(new URL('../src/', import.meta.url), { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && entry.name !== 'internal')
  .map(({ name }) => name)
  .sort()

it('builds and exports every component folder', () => {
  const entries = Object.fromEntries([
    ['index', 'src/index.ts'],
    ['provider', 'src/provider.ts'],
    ...componentNames.map((name) => [name, `src/${name}/index.ts`]),
  ])
  for (const build of builds) expect(build.entry, String(build.outDir)).toEqual(entries)

  expect(Object.keys(manifest.exports).sort()).toEqual(
    [
      '.',
      './package.json',
      './provider',
      './styles.css',
      ...componentNames.flatMap((name) => [`./${name}`, `./${name}.css`]),
    ].sort(),
  )
  for (const [subpath, entry] of Object.entries(manifest.exports)) {
    const files = typeof entry === 'string' ? [entry] : Object.values(entry)
    for (const file of files) {
      expect(
        existsSync(new URL(file, new URL('../', import.meta.url))),
        `${subpath} -> ${file}`,
      ).toBe(true)
    }
  }
})

it('ships the listed component CSS files and includes them in styles.css', () => {
  const dist = new URL('../dist/', import.meta.url)
  expect(
    readdirSync(dist)
      .filter((file) => file.endsWith('.css'))
      .sort(),
  ).toEqual(['styles.css', ...componentNames.map((name) => `${name}.css`)].sort())
  const styles = readFileSync(new URL('styles.css', dist), 'utf8')
  for (const name of componentNames) {
    expect(styles, `${name} rules missing from styles.css`).toContain(`[data-scope="${name}"]`)
  }
})

it('makes button.css self-contained for the loader icon it draws, without duplicating icon styles in styles.css', () => {
  const button = readFileSync(new URL('../dist/button.css', import.meta.url), 'utf8')
  expect(button).toContain('var(--ori-icon-size, var(--ptp-icon-size))')

  const styles = readFileSync(new URL('../dist/styles.css', import.meta.url), 'utf8')
  const iconSource = readFileSync(new URL('../src/icon/icon.css', import.meta.url), 'utf8')
  const count = (css: string, needle: string) => css.split(needle).length - 1
  expect(count(styles, '--ori-icon-size')).toBe(count(iconSource, '--ori-icon-size'))
})
