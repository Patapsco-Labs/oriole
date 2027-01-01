import { Switch } from '@patapsco/oriole/switch'
import { hydrate } from '@solidjs/web'
import { createComponent } from 'solid-js'

const app = document.getElementById('app')
if (!app) throw new Error('Missing Switch fixture root')
hydrate(
  () =>
    createComponent(Switch, {
      children: 'Sync preferences',
      onCheckedChange: (checked) => {
        app.dataset.checkedChange = String(checked)
      },
    }),
  app,
)
app.dataset.hydrated = 'true'
