import { LocaleProvider } from '@ark-ui/solid/locale'
import { useSwitch } from '@ark-ui/solid/switch'
import { createSignal, For, Repeat } from 'solid-js'
import { fn } from 'storybook/test'
import type { Meta, StoryObj } from 'storybook-solidjs-vite'
import { Button } from '../button'
import { Switch, type SwitchCheckedChangeDetails } from './switch'

const meta = {
  title: 'Components/Switch',
  component: Switch,
} satisfies Meta<typeof Switch>

export default meta
type Story = StoryObj<typeof meta>

/** The design page's rows: checked, unchecked, invalid and required, and both disabled states. */
export const Uncontrolled: Story = {
  args: { onCheckedChange: fn() },
  render: (args) => (
    <main
      style={{
        display: 'flex',
        'flex-direction': 'column',
        'align-items': 'flex-start',
        gap: '8px',
      }}
    >
      <Switch {...args} defaultChecked>
        Snap to grid
      </Switch>
      <Switch>Show labels</Switch>
      <Switch invalid required>
        Invalid
      </Switch>
      <Switch disabled>Live updates, off and disabled</Switch>
      <Switch defaultChecked disabled>
        Auto save, on and disabled
      </Switch>
    </main>
  ),
}

/** A controlled switch: the caller's signal owns `checked`, and outside changes move the thumb. */
export const Controlled: Story = {
  args: { onCheckedChange: fn() },
  render: (args) => {
    const [checked, setChecked] = createSignal(false)
    return (
      <main
        style={{
          display: 'flex',
          'flex-direction': 'column',
          'align-items': 'flex-start',
          gap: '8px',
        }}
      >
        <Switch
          checked={checked()}
          onCheckedChange={(value, details) => {
            args.onCheckedChange?.(value, details)
            setChecked(value)
          }}
          class="live-updates"
          style={{ 'letter-spacing': '1px' }}
          ref={(label) => {
            label.dataset.refTarget = 'switch'
          }}
        >
          Live updates
        </Switch>
        <Button onClick={() => setChecked(false)}>Turn off</Button>
      </main>
    )
  },
}

/** Parts-layer callbacks keep Ark's signature: the details object is the only argument. */
interface ComposedArgs {
  onCheckedChange?: ((details: SwitchCheckedChangeDetails) => void) | undefined
}

/** The parts layer: styled Root, Control, Thumb, Label and HiddenInput composed by hand, plus a RootProvider driven by Ark's `useSwitch`. */
export const Composed = {
  args: { onCheckedChange: fn() },
  render: (args: ComposedArgs) => {
    const provided = useSwitch({ defaultChecked: true })
    return (
      <main
        style={{
          display: 'flex',
          'flex-direction': 'column',
          'align-items': 'flex-start',
          gap: '8px',
        }}
      >
        <Switch.Root onCheckedChange={args.onCheckedChange}>
          <Switch.Control>
            <Switch.Thumb />
          </Switch.Control>
          <Switch.Label>Snap to grid</Switch.Label>
          <Switch.HiddenInput />
          <Switch.Context>{(api) => <span>{api().checked ? 'On' : 'Off'}</span>}</Switch.Context>
        </Switch.Root>
        <Switch.RootProvider value={provided}>
          <Switch.Control>
            <Switch.Thumb />
          </Switch.Control>
          <Switch.Label>Provided switch</Switch.Label>
          <Switch.HiddenInput />
        </Switch.RootProvider>
      </main>
    )
  },
} satisfies StoryObj<Meta<ComposedArgs>>

/** A scrollable region of many switches: the hidden inputs must not escape it. */
export const Scrolling: Story = {
  render: () => (
    <main>
      <section aria-label="Preferences" style={{ height: '96px', overflow: 'auto' }}>
        <Repeat count={120}>
          {(i) => (
            <div>
              <Switch>Setting {i + 1}</Switch>
            </div>
          )}
        </Repeat>
      </section>
    </main>
  ),
}

/** Naming and description attributes land on the focusable input; a visible label is optional. */
export const AccessibleNames: Story = {
  render: () => (
    <main>
      <p id="switch-help">Syncs changes in the background.</p>
      <p id="external-switch-label">Background sync</p>
      <Switch aria-label="Quiet hours" aria-describedby="switch-help" />
      <Switch aria-labelledby="external-switch-label" aria-describedby="switch-help">
        Sync
      </Switch>
      <Switch aria-label="Alert sounds">Sounds</Switch>
    </main>
  ),
}

/** Track widths — default, fixed and percentage — in both text directions. */
export const Wide: Story = {
  render: () => (
    <main>
      <For
        each={
          [
            { locale: 'en-US', direction: 'ltr' },
            { locale: 'ar', direction: 'rtl' },
          ] as const
        }
      >
        {({ locale, direction }) => (
          <LocaleProvider locale={locale}>
            <section aria-label={direction} style={{ display: 'grid', 'justify-items': 'start' }}>
              <Switch>Default {direction}</Switch>
              <Switch style={{ '--ori-switch-width': '48px' }}>Fixed {direction}</Switch>
              <Switch style={{ width: '200px', '--ori-switch-width': '50%' }}>
                Percentage {direction}
              </Switch>
            </section>
          </LocaleProvider>
        )}
      </For>
    </main>
  ),
}
