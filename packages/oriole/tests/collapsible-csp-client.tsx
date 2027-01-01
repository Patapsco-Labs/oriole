import { hydrate } from '@solidjs/web'
import { HydrationApp } from './collapsible-csp-app'

const app = document.getElementById('app')
if (!app) throw new Error('Missing Collapsible fixture root')
const mode = new URLSearchParams(window.location.search).get('icon')
const warnings: string[] = []
const warn = console.warn
console.warn = (...args: unknown[]) => {
  warnings.push(args.map(String).join(' '))
  warn.apply(console, args)
}
try {
  hydrate(
    () => (
      <HydrationApp
        icon={mode}
        onButtonClick={() => {
          app.dataset.buttonClicks = String(Number(app.dataset.buttonClicks ?? '0') + 1)
        }}
        onOpenChange={(open) => {
          app.dataset.openChange = String(open)
        }}
      />
    ),
    app,
  )
} catch (error) {
  app.dataset.hydrationError =
    error instanceof Error ? `${error.name}: ${error.message}\n${error.stack}` : String(error)
} finally {
  console.warn = warn
  app.dataset.warnings = warnings.join('\n')
}
app.dataset.hydrated = 'true'
