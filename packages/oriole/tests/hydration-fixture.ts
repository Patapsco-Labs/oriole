import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import solid from '@solidjs/vite-plugin'
import { build } from 'vite'
import { blockedInlineStylesFixture } from './blocked-inline-styles-fixture.ts'

const SETUPS = new Set(['vite', 'precompiled'])
const MODES = new Set(['default', 'data', 'component'])

interface BuiltSetup {
  render: (icon: string | null) => string
  clientFile: string
}

const setups = new Map<string, Promise<BuiltSetup>>()

/**
 * Builds the fixture app two ways so the test compares the packaged pipeline
 * with a consumer's own hydratable compile:
 * - `vite`: this Vite build compiles `@patapsco/oriole` from `dist/solid`
 *   (raw JSX) inline, server and client both hydratable.
 * - `precompiled`: the server side runs `dist/server` through Node's `node`
 *   condition and the client side bundles `dist/browser`, i.e. the shipped
 *   artifacts — hydration only works if the browser build was compiled
 *   `hydratable`.
 */
async function buildSetup(setup: string, root: string): Promise<BuiltSetup> {
  const packageDir = resolve(root, 'packages/oriole')
  const testsDir = resolve(packageDir, 'tests')
  const outDir = resolve(packageDir, '.scratch/hydration', setup)
  const uncompiled = setup === 'vite'

  await build({
    configFile: false,
    root,
    mode: 'production',
    logLevel: 'warn',
    plugins: [solid({ ssr: true })],
    resolve: {
      dedupe: ['solid-js', '@solidjs/web'],
      alias: uncompiled
        ? [
            {
              find: /^@patapsco\/oriole$/,
              replacement: resolve(packageDir, 'dist/solid/index.jsx'),
            },
          ]
        : [],
    },
    ssr: uncompiled
      ? { noExternal: [/^@patapsco\/oriole(?:\/|$)/, /^@ark-ui\/solid(?:\/|$)/] }
      : { external: ['@patapsco/oriole'] },
    build: {
      ssr: resolve(testsDir, 'hydration-server.tsx'),
      outDir: resolve(outDir, 'server'),
      emptyOutDir: true,
      minify: false,
      rollupOptions: {
        output: { entryFileNames: 'entry.mjs', codeSplitting: false },
      },
    },
  })

  await build({
    configFile: false,
    root,
    mode: 'production',
    logLevel: 'warn',
    plugins: [solid({ ssr: true })],
    resolve: {
      dedupe: ['solid-js', '@solidjs/web'],
      alias: [
        {
          find: /^@patapsco\/oriole$/,
          replacement: resolve(
            packageDir,
            uncompiled ? 'dist/solid/index.jsx' : 'dist/browser/index.js',
          ),
        },
      ],
    },
    build: {
      outDir: resolve(outDir, 'client'),
      emptyOutDir: true,
      minify: false,
      rollupOptions: {
        input: resolve(testsDir, 'hydration-client.tsx'),
        output: { entryFileNames: 'entry.mjs', codeSplitting: false },
      },
    },
  })

  const serverModule = (await import(pathToFileURL(resolve(outDir, 'server/entry.mjs')).href)) as {
    render: (icon: string | null) => string
  }
  return { render: serverModule.render, clientFile: resolve(outDir, 'client/entry.mjs') }
}

function getSetup(setup: string, root: string): Promise<BuiltSetup> {
  let promise = setups.get(setup)
  if (!promise) {
    promise = buildSetup(setup, root)
    setups.set(setup, promise)
  }
  return promise
}

function readSetup(url: URL) {
  const setup = url.searchParams.get('setup') ?? ''
  return SETUPS.has(setup) ? setup : 'vite'
}

/** Serve SSR hydration fixture pages and their hydration bundles under a real style-attribute policy. */
export const hydrationFixture = blockedInlineStylesFixture({
  name: 'hydration',
  stylesheet: 'collapsible.css',
  async render(url, root) {
    const requested = url.searchParams.get('icon') ?? ''
    const { render } = await getSetup(readSetup(url), root)
    return render(MODES.has(requested) ? requested : 'default')
  },
  async client(url, root) {
    const { clientFile } = await getSetup(readSetup(url), root)
    return readFileSync(clientFile, 'utf8')
  },
})
