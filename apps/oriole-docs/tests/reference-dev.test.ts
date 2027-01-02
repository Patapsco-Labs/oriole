// The generated reference must regenerate in dev when ANY local TypeScript
// dependency of the props graph changes — including shared sources the entry
// merely imports and the tsconfig `extends` chain itself. Each scenario runs
// a real, isolated Vite dev server over a mkdtemp fixture: the shared file
// changes on disk and the next transformRequest must serve new literals.

import { mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer, type ViteDevServer } from 'vite'
import { afterAll, describe, expect, it } from 'vitest'
import { docsReference } from '../src/site-kit/reference-plugin'

const appRoot = fileURLToPath(new URL('..', import.meta.url))
const MODULE_URL = 'virtual:docs-reference/Widget'
const servers: ViteDevServer[] = []
const fixtures: string[] = []

afterAll(async () => {
  for (const server of servers) await server.close()
  for (const dir of fixtures) rmSync(dir, { recursive: true, force: true })
})

function writeFixture(files: Record<string, string>): string {
  // Canonicalize so watcher events and TypeScript file names agree.
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'docs-reference-')))
  fixtures.push(dir)
  for (const [name, content] of Object.entries(files)) {
    writeFileSync(join(dir, name), content)
  }
  return dir
}

const componentSources = (dir: string) => ({
  optionsFile: join(dir, 'options.json'),
  components: {
    Widget: {
      scope: 'widget',
      entryPoints: [join(dir, 'entry.tsx')],
      css: join(dir, 'widget.css'),
      anatomy: { root: { 'data-part': 'root' } },
      attributes: { root: [] as string[] },
    },
  },
})

async function devServer(options: Parameters<typeof docsReference>[0]) {
  const server = await createServer({
    configFile: false,
    root: appRoot,
    plugins: [docsReference(options)],
    server: { middlewareMode: true, ws: false },
    optimizeDeps: { noDiscovery: true },
    logLevel: 'silent',
  })
  servers.push(server)
  return server
}

async function generatedCode(server: ViteDevServer): Promise<string> {
  const result = await server.transformRequest(MODULE_URL)
  return result?.code ?? ''
}

const literal = (union: string) => JSON.stringify(union)

async function pollForLiteral(server: ViteDevServer, union: string, stale: string) {
  await expect
    .poll(async () => generatedCode(server), { timeout: 20_000, interval: 100 })
    .toSatisfy((code) => code.includes(literal(union)) && !code.includes(literal(stale)))
}

describe('generated reference dev invalidation', () => {
  it('regenerates when a shared TypeScript dependency changes', async () => {
    const dir = writeFixture({
      'entry.tsx': `import type { SharedProps } from './shared'
export interface WidgetProps extends SharedProps {}
`,
      'shared.ts': `export interface SharedProps {
  /** The visual choice. */
  intent: 'first' | 'second'
}
`,
      'options.json': JSON.stringify({ tsconfig: './tsconfig.json', disableSources: false }),
      'tsconfig.json': JSON.stringify({
        compilerOptions: {
          types: [],
          noEmit: true,
          strict: true,
          jsx: 'preserve',
          module: 'esnext',
          moduleResolution: 'bundler',
          skipLibCheck: true,
        },
        include: ['entry.tsx'],
      }),
      'widget.css': '/* no widget variables */\n',
    })
    const server = await devServer(componentSources(dir))
    try {
      expect(await generatedCode(server)).toContain(literal('"first" | "second"'))

      writeFileSync(
        join(dir, 'shared.ts'),
        `export interface SharedProps {
  /** The visual choice. */
  intent: 'first' | 'third'
}
`,
      )
      await pollForLiteral(server, '"first" | "third"', '"first" | "second"')
    } finally {
      await server.close()
      servers.splice(servers.indexOf(server), 1)
    }
  }, 60_000)

  it('regenerates when the tsconfig extends chain redirects a dependency', async () => {
    const dir = writeFixture({
      'entry.tsx': `import type { SharedProps } from 'shared-props'
export interface WidgetProps extends SharedProps {}
`,
      'shared.ts': `export interface SharedProps {
  /** The visual choice. */
  intent: 'first' | 'second'
}
`,
      'alternate.ts': `export interface SharedProps {
  /** The visual choice. */
  intent: 'alpha' | 'beta'
}
`,
      'base.json': JSON.stringify({
        compilerOptions: {
          paths: { 'shared-props': ['./shared.ts'] },
          types: [],
          noEmit: true,
          strict: true,
          jsx: 'preserve',
          module: 'esnext',
          moduleResolution: 'bundler',
          skipLibCheck: true,
        },
      }),
      'tsconfig.json': JSON.stringify({ extends: './base.json', include: ['entry.tsx'] }),
      'options.json': JSON.stringify({ tsconfig: './tsconfig.json', disableSources: false }),
      'widget.css': '/* no widget variables */\n',
    })
    const server = await devServer(componentSources(dir))
    try {
      expect(await generatedCode(server)).toContain(literal('"first" | "second"'))

      writeFileSync(
        join(dir, 'base.json'),
        JSON.stringify({
          compilerOptions: {
            paths: { 'shared-props': ['./alternate.ts'] },
            types: [],
            noEmit: true,
            strict: true,
            jsx: 'preserve',
            module: 'esnext',
            moduleResolution: 'bundler',
            skipLibCheck: true,
          },
        }),
      )
      await pollForLiteral(server, '"alpha" | "beta"', '"first" | "second"')
    } finally {
      await server.close()
      servers.splice(servers.indexOf(server), 1)
    }
  }, 60_000)
})
