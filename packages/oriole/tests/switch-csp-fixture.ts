import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import { blockedInlineStylesFixture } from './blocked-inline-styles-fixture.ts'

/** Serve an isolated SSR Switch fixture under a real style-attribute policy. */
export const switchCspFixture = blockedInlineStylesFixture({
  name: 'switch-csp',
  stylesheet: 'switch.css',
  client: '/packages/oriole/tests/switch-csp-client.ts',
  render(_url, root) {
    return execFileSync(
      process.execPath,
      [
        '--conditions=worker',
        '--input-type=module',
        '--eval',
        `
        import { Switch } from '@patapsco/oriole/switch'
        import { renderToString } from '@solidjs/web'
        import { createComponent } from 'solid-js'
        console.log(renderToString(() => createComponent(Switch, { children: 'Sync preferences' })))
        `,
      ],
      { cwd: resolve(root, 'packages/oriole'), encoding: 'utf8' },
    ).trimEnd()
  },
})
