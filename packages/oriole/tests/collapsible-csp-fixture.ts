import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import type { Plugin } from 'vite'

/** Serve an isolated SSR Collapsible fixture under a real style-attribute policy. */
export const collapsibleCspFixture: Plugin = {
  name: 'collapsible-csp-fixture',
  configureServer(server) {
    server.middlewares.use('/__collapsible-csp', (_request, response) => {
      const document = execFileSync(
        process.execPath,
        [
          '--conditions=worker',
          '--input-type=module',
          '--eval',
          `
          import { ark } from '@ark-ui/solid/factory'
          import { Collapsible } from '@patapsco/oriole/collapsible'
          import { generateHydrationScript, renderToString } from '@solidjs/web'
          import { createComponent } from 'solid-js'
          const tall = 'Collapsible groups keep long reference text readable without pushing the rest of the sidebar out of view. '.repeat(3)
          const markup = renderToString(() => createComponent(Collapsible, {
            defaultOpen: true,
            trigger: 'Documentation',
            // The same tree as the client, created lazily like compiled JSX, so
            // every element carries the hydration key the client looks up.
            get children() {
              return [
                createComponent(ark.p, { children: tall }),
                createComponent(ark.a, { href: '#getting-started', children: 'Getting started' }),
              ]
            },
          }))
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
