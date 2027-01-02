import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseSync } from 'vite'
import { expect, it } from 'vitest'
import manifest from '../package.json'
import builds from '../tsdown.config'

const dist = new URL('../dist/', import.meta.url)
const src = new URL('../src/', import.meta.url)

function styleSelectors(css: string, name: string) {
  const scope = `[data-scope="${name}"]`
  return css
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.startsWith(scope))
    .sort()
}

function runtimeImports(file: string, code: string) {
  const { program, errors } = parseSync(file, code)
  expect(errors, file).toEqual([])
  return program.body.flatMap((node) => {
    if (node.type !== 'ImportDeclaration' || node.importKind === 'type') return []
    if (
      node.specifiers.length > 0 &&
      node.specifiers.every(
        (specifier) => specifier.type === 'ImportSpecifier' && specifier.importKind === 'type',
      )
    )
      return []
    return [node.source.value]
  })
}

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

const componentNames = readdirSync(src, { withFileTypes: true })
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

it('re-exports every component runtime export from the root entry unchanged', () => {
  execFileSync(
    process.execPath,
    [
      '--input-type=module',
      '--eval',
      `
      import assert from 'node:assert/strict'
      const [packageName, ...components] = process.argv.slice(1)
      const root = await import(packageName)
      for (const component of components) {
        const subpath = await import(packageName + '/' + component)
        for (const [name, value] of Object.entries(subpath)) {
          assert.ok(Object.hasOwn(root, name), component + ': missing root export ' + name)
          assert.strictEqual(root[name], value, component + ': root export ' + name + ' must match the component export')
        }
      }
    `,
      manifest.name,
      ...componentNames,
    ],
    { cwd: new URL('../', import.meta.url), encoding: 'utf8' },
  )
})

it('ships the listed component CSS files and includes them in styles.css', () => {
  expect(
    readdirSync(dist)
      .filter((file) => file.endsWith('.css'))
      .sort(),
  ).toEqual(['styles.css', ...componentNames.map((name) => `${name}.css`)].sort())
  const styles = readFileSync(new URL('styles.css', dist), 'utf8')
  for (const name of componentNames) {
    const css = readFileSync(new URL(`${name}.css`, dist), 'utf8')
    const expected = styleSelectors(css, name)
    expect(expected, `${name}.css must contain its own rules`).not.toHaveLength(0)
    expect(styleSelectors(styles, name), `${name} rules in styles.css`).toEqual(expected)
  }
})

it('ignores type-only imports when checking component style dependencies', () => {
  expect(
    runtimeImports(
      'component.tsx',
      `
    import type { ButtonProps } from '../button'
    import { type PanelProps } from '../panel'
    import { Icon, type IconSource } from '../icon'
    import '../divider'
  `,
    ),
  ).toEqual(['../icon', '../divider'])
})

it.each(componentNames)('ships standalone %s styles with its runtime component imports', (name) => {
  const srcPath = fileURLToPath(src)
  const dependencies = new Set<string>()
  for (const entry of readdirSync(new URL(`${name}/`, src), {
    recursive: true,
    withFileTypes: true,
  })) {
    if (
      !entry.isFile() ||
      !/\.tsx?$/.test(entry.name) ||
      /\.(?:d|test|stories)\.tsx?$/.test(entry.name)
    )
      continue
    const file = resolve(entry.parentPath, entry.name)
    for (const specifier of runtimeImports(file, readFileSync(file, 'utf8'))) {
      if (!specifier.startsWith('.')) continue
      const [dependency] = relative(srcPath, resolve(dirname(file), specifier)).split(sep)
      if (dependency && dependency !== name && componentNames.includes(dependency))
        dependencies.add(dependency)
    }
  }
  const css = readFileSync(new URL(`${name}.css`, dist), 'utf8')
  for (const dependency of dependencies) {
    const dependencyCss = readFileSync(new URL(`${dependency}.css`, dist), 'utf8')
    const expected = styleSelectors(dependencyCss, dependency)
    expect(expected, `${dependency}.css must contain its own rules`).not.toHaveLength(0)
    expect(styleSelectors(css, dependency), `${name}.css is missing ${dependency} rules`).toEqual(
      expected,
    )
  }
})

it('documents all package exports in the README export table', () => {
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8')
  const table = readme.split(/^## Exports\s*$/m)[1]?.split(/^## /m)[0] ?? ''
  const documented = Array.from(table.matchAll(/^\|\s*`([^`]+)`\s*\|/gm), ([, path]) => path).sort()
  const exported = Object.keys(manifest.exports)
    .map((subpath) => `${manifest.name}${subpath.slice(1)}`)
    .sort()
  expect(documented).toEqual(exported)
})

it('makes button.css self-contained for the loader icon it draws, without duplicating icon styles in styles.css', () => {
  const button = readFileSync(new URL('../dist/button.css', import.meta.url), 'utf8')
  expect(button).toContain('var(--ori-icon-size, var(--ptp-icon-size))')

  const styles = readFileSync(new URL('../dist/styles.css', import.meta.url), 'utf8')
  const iconSource = readFileSync(new URL('../src/icon/icon.css', import.meta.url), 'utf8')
  const count = (css: string, needle: string) => css.split(needle).length - 1
  expect(count(styles, '--ori-icon-size')).toBe(count(iconSource, '--ori-icon-size'))
})
