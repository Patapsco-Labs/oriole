import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import type { Plugin } from 'vite'

/** Serve an isolated SSR Switch fixture under a real style-attribute policy. */
export const switchCspFixture: Plugin = {
  name: 'switch-csp-fixture',
  configureServer(server) {
    server.middlewares.use('/__switch-csp', (_request, response) => {
      const document = execFileSync(
        process.execPath,
        [
          '--conditions=worker',
          '--input-type=module',
          '--eval',
          `
          import { Switch } from '@patapsco/oriole/switch'
          import { generateHydrationScript, renderToString } from '@solidjs/web'
          import { createComponent } from 'solid-js'
          const markup = renderToString(() => createComponent(Switch, { children: 'Sync preferences' }))
          console.log('<!doctype html><html lang="en"><head><title>Switch CSP</title><link rel="stylesheet" href="/packages/tokens/dist/tokens.css?direct"><link rel="stylesheet" href="/packages/oriole/dist/switch.css?direct">' + generateHydrationScript({ eventNames: [] }) + '</head><body><div id="policy-probe" style="display:none">CSP probe</div><main id="app">' + markup + '</main></body></html>')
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
