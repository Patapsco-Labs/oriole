import { playwright } from '@vitest/browser-playwright'
import { defineConfig, mergeConfig } from 'vitest/config'
import { collapsibleCspFixture } from './packages/oriole/tests/collapsible-csp-fixture.ts'
import { switchCspFixture } from './packages/oriole/tests/switch-csp-fixture.ts'
import viteConfig from './vite.config.ts'

export default mergeConfig(
  viteConfig,
  defineConfig({
    plugins: [collapsibleCspFixture, switchCspFixture],
    test: {
      include: ['packages/**/*.browser.test.ts'],
      setupFiles: ['.storybook/vitest.setup.ts'],
      browser: {
        enabled: true,
        headless: true,
        provider: playwright(),
        instances: [{ browser: 'chromium' }, { browser: 'firefox' }, { browser: 'webkit' }],
      },
    },
  }),
)
