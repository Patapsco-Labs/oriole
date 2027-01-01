import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import solid from '@solidjs/vite-plugin'
import { generateHydrationScript } from '@solidjs/web'
import { build, type Plugin } from 'vite'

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
      ssr: resolve(testsDir, 'collapsible-csp-server.tsx'),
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
        input: resolve(testsDir, 'collapsible-csp-client.tsx'),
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

/** Serve SSR Collapsible fixture pages and their hydration bundles under a real style-attribute policy. */
export const collapsibleCspFixture: Plugin = {
  name: 'collapsible-csp-fixture',
  configureServer(server) {
    server.middlewares.use((request, response, next) => {
      const url = new URL(request.originalUrl ?? request.url ?? '/', 'http://localhost')
      const root = server.config.root
      const requestedSetup = url.searchParams.get('setup') ?? ''
      const setup = SETUPS.has(requestedSetup) ? requestedSetup : 'vite'
      if (url.pathname === '/__collapsible-csp') {
        const icon = MODES.has(url.searchParams.get('icon') ?? '')
          ? url.searchParams.get('icon')
          : 'default'
        getSetup(setup, root)
          .then(({ render }) => {
            const markup = render(icon)
            const document =
              '<!doctype html><html lang="en"><head><title>Collapsible CSP</title><link rel="stylesheet" href="/packages/tokens/dist/tokens.css?direct"><link rel="stylesheet" href="/packages/oriole/dist/collapsible.css?direct">' +
              generateHydrationScript({ eventNames: [] }) +
              `</head><body><div id="policy-probe" style="display:none">CSP probe</div><div id="app">${markup}</div></body></html>`
            response.setHeader('Content-Type', 'text/html; charset=utf-8')
            response.setHeader('Content-Security-Policy', "style-src-attr 'none'")
            response.end(document)
          })
          .catch(next)
      } else if (url.pathname === '/__collapsible-csp-client') {
        getSetup(setup, root)
          .then(({ clientFile }) => {
            response.setHeader('Content-Type', 'text/javascript; charset=utf-8')
            response.end(readFileSync(clientFile, 'utf8'))
          })
          .catch(next)
      } else {
        next()
      }
    })
  },
}
