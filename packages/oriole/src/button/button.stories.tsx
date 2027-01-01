import { fn } from 'storybook/test'
import type { Meta, StoryObj } from 'storybook-solidjs-vite'
import { Button } from './button'

const meta = {
  title: 'Components/Button',
  component: Button,
} satisfies Meta<typeof Button>

export default meta
type Story = StoryObj<typeof meta>

/** The first row of the design page: solid default and primary at md, with disabled. */
export const Solid: Story = {
  args: { onClick: fn() },
  render: (args) => (
    <div style={{ display: 'flex', 'flex-wrap': 'wrap', 'align-items': 'center', gap: '8px' }}>
      <Button {...args}>Default</Button>
      <Button intent="primary">Primary</Button>
      <Button disabled>Default disabled</Button>
      <Button intent="primary" disabled>
        Primary disabled
      </Button>
    </div>
  ),
}
