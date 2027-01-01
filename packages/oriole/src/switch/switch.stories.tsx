import { useSwitch } from '@ark-ui/solid/switch'
import { createSignal } from 'solid-js'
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
