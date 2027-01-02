import { hydrate } from '@solidjs/web'
import { HydrationApp } from './hydration-app'

const app = document.getElementById('app')
if (!app) throw new Error('Missing hydration fixture root')
const mode = new URLSearchParams(window.location.search).get('icon')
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
app.dataset.hydrated = 'true'
