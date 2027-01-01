import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import type { Plugin } from 'vite'

const MODES = new Set(['default', 'data', 'component'])

/** Serve an isolated SSR Collapsible fixture under a real style-attribute policy. */
export const collapsibleCspFixture: Plugin = {
  name: 'collapsible-csp-fixture',
  configureServer(server) {
    server.middlewares.use('/__collapsible-csp', (request, response) => {
      const icon = new URL(request.url ?? '/', 'http://localhost').searchParams.get('icon')
      // Only whitelisted values reach the eval script below.
      const mode = icon && MODES.has(icon) ? icon : 'default'
      const document = execFileSync(
        process.execPath,
        [
          '--conditions=worker',
          '--input-type=module',
          '--eval',
          `
          import { ark } from '@ark-ui/solid/factory'
          import { Collapsible } from '@patapsco/oriole/collapsible'
          import { OrioleProvider } from '@patapsco/oriole/provider'
          import { generateHydrationScript, renderToString } from '@solidjs/web'
          import { createComponent } from 'solid-js'
          const tall = 'Collapsible groups keep long reference text readable without pushing the rest of the sidebar out of view. '.repeat(3)
          const mode = ${JSON.stringify(mode)}
          const icons =
            mode === 'data'
              ? {
                  chevronRight: [
                    ['path', { d: 'M7 4L17 12L7 20Z', fill: 'currentColor' }],
                    ['circle', { cx: 12, cy: 12, r: 1 }],
                  ],
                }
              : mode === 'component'
                ? {
                    chevronRight: () =>
                      createComponent(ark.svg, {
                        viewBox: '0 0 24 24',
                        'data-fixture-chevron': 'component',
                        get children() {
                          return createComponent(ark.path, { d: 'M4 8L20 12L4 16Z' })
                        },
                      }),
                  }
                : {}
          const markup = renderToString(() =>
            createComponent(OrioleProvider, {
              icons,
              get children() {
                return createComponent(Collapsible, {
                  defaultOpen: true,
                  trigger: 'Documentation',
                  // Match the client's lazy JSX children so hydration keys line up.
                  get children() {
                    return [
                      createComponent(ark.p, { children: tall }),
                      createComponent(ark.a, { href: '#getting-started', children: 'Getting started' }),
                    ]
                  },
                })
              },
            }),
          )
          console.log('<!doctype html><html lang="en"><head><title>Collapsible CSP</title><link rel="stylesheet" href="/packages/tokens/dist/tokens.css?direct"><link rel="stylesheet" href="/packages/oriole/dist/collapsible.css?direct">' + generateHydrationScript({ eventNames: [] }) + '</head><body><div id="policy-probe" style="display:none">CSP probe</div><main id="app">' + markup + '</main></body></html>')
          `,
        ],
        { cwd: resolve(server.config.root, 'packages/oriole'), encoding: 'utf8' },
      )
      response.setHeader('Content-Type', 'text/html; charset=utf-8')
      response.setHeader('Content-Security-Policy', "style-src-attr 'none'")
      response.end(document)
    })
  },
}
