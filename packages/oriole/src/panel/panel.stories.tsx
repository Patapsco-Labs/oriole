import type { Meta, StoryObj } from 'storybook-solidjs-vite'
import { Button } from '../button/button'
import type { IconData } from '../icon/icon'
import { Icon } from '../icon/icon'
import { Panel } from './panel'

const meta = {
  title: 'Components/Panel',
  component: Panel,
} satisfies Meta<typeof Panel>

export default meta
type Story = StoryObj<typeof meta>

// Copied from packages/icons/svg/{layers,plus}.svg until @patapsco/icons is a
// package.
const layers: IconData = [
  ['path', { d: 'M12 2L23 8.5L12 15L1 8.5Z', fill: 'currentColor', stroke: 'none' }],
  ['path', { d: 'M2 14L12 20L22 14', 'stroke-linecap': 'butt' }],
]
const plus: IconData = [['path', { d: 'M12 4V20M4 12H20', 'stroke-linecap': 'butt' }]]

/** A panel with a header (icon, title, action) and a body, next to a body-only panel. */
export const Composed: Story = {
  render: () => (
    <main
      style={{ display: 'flex', 'flex-direction': 'column', gap: '12px', 'max-width': '360px' }}
    >
      <Panel>
        <Panel.Header>
          <Icon icon={layers} />
          <span style={{ flex: '1' }}>Layers</span>
          <Button>
            <Icon icon={plus} /> Add layer
          </Button>
        </Panel.Header>
        <Panel.Body>Three layers are visible.</Panel.Body>
      </Panel>
      <Panel>
        <Panel.Body>A panel with no header.</Panel.Body>
      </Panel>
    </main>
  ),
}

/** Density is inherited from the nearest boundary: a compact island inside a comfortable layout keeps compact padding. */
export const NestedDensity: Story = {
  render: () => (
    <main
      data-ptp-density="comfortable"
      style={{ display: 'flex', 'flex-direction': 'column', gap: '12px' }}
    >
      <Panel>
        <Panel.Body>Comfortable body</Panel.Body>
      </Panel>
      <div data-ptp-density="compact">
        <Panel>
          <Panel.Body>Compact body</Panel.Body>
        </Panel>
      </div>
    </main>
  ),
}

/** A panel with only a header, such as a collapsed section. */
export const HeaderOnly: Story = {
  render: () => (
    <main style={{ 'max-width': '360px' }}>
      <Panel>
        <Panel.Header>
          <Icon icon={layers} />
          <span style={{ flex: '1' }}>Layers</span>
        </Panel.Header>
      </Panel>
    </main>
  ),
}
