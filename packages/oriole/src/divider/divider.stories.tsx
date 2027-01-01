import type { Meta, StoryObj } from 'storybook-solidjs-vite'
import { Divider } from './divider'

const meta = {
  title: 'Components/Divider',
  component: Divider,
} satisfies Meta<typeof Divider>

export default meta
type Story = StoryObj<typeof meta>

/** A horizontal divider between blocks, then vertical dividers in a row. */
export const Orientations: Story = {
  render: () => (
    <main>
      <p>Above the divider</p>
      <Divider />
      <div
        style={{
          display: 'flex',
          'align-items': 'center',
          gap: '8px',
          'margin-top': '12px',
        }}
      >
        <span>Left</span>
        <Divider orientation="vertical" />
        <span>Middle</span>
        <Divider orientation="vertical" />
        <span>Right</span>
      </div>
    </main>
  ),
}

/** --ori-divider-color tunes the line. */
export const Tuned: Story = {
  render: () => (
    <main>
      <p>Above the divider</p>
      <Divider style={{ '--ori-divider-color': 'var(--ptp-color-border-strong)' }} />
    </main>
  ),
}
