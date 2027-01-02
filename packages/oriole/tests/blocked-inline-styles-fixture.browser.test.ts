import { expect, it, onTestFinished } from 'vitest'
import { hydrateBlockedInlineStyles } from './blocked-inline-styles-fixture'

function hydrateWith(scenario: string) {
  return hydrateBlockedInlineStyles({
    name: 'blocked-inline-styles-diagnostics',
    query: { scenario },
    onCleanup: onTestFinished,
  })
}

it('includes iframe diagnostics when the hydration client throws', async () => {
  await expect(hydrateWith('throw')).rejects.toThrow(
    /did not mark the frame hydrated[\s\S]*console\.error: client error before crash[\s\S]*uncaught error: .*client crashed/,
  )
})

it.each([
  { scenario: 'warn', diagnostic: 'console.warn: client warning' },
  { scenario: 'error', diagnostic: 'console.error: client console error' },
])('rejects a hydrated frame that logs a console $scenario', async ({ scenario, diagnostic }) => {
  await expect(hydrateWith(scenario)).rejects.toThrow(`hydrated with diagnostics:\n${diagnostic}`)
})
