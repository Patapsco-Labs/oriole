import { Search as LucideSearch } from '@lucide/solid'
import { Search as lucide } from 'lucide'
import { createSignal } from 'solid-js'
import type { Meta, StoryObj } from 'storybook-solidjs-vite'
import { Button } from '../button/button'
import { useBuiltInIcon } from '../oriole-provider'
import { OrioleProvider } from '../provider'
import type { BuiltInIcons, IconData, IconSource } from './index'
import { Icon } from './index'
import { tablerFilter, tablerStar } from './tabler-fixtures'

const meta = {
  title: 'Components/Icon',
  component: Icon,
} satisfies Meta<typeof Icon>

export default meta
type Story = StoryObj<typeof meta>

// Copied from packages/icons/svg/{layers,filter,plus}.svg until @patapsco/icons
// is a package. Solid shapes set their own fill and stroke; stroked paths set
// stroke-linecap to butt, matching how Oriole draws them.
const orioleLayers: IconData = [
  ['path', { d: 'M12 2L23 8.5L12 15L1 8.5Z', fill: 'currentColor', stroke: 'none' }],
  ['path', { d: 'M2 14L12 20L22 14', 'stroke-linecap': 'butt' }],
]
const orioleFilter: IconData = [
  ['path', { d: 'M3 4H21L14 13V20L10 18V13Z', 'stroke-linecap': 'butt' }],
]
const oriolePlus: IconData = [['path', { d: 'M12 4V20M4 12H20', 'stroke-linecap': 'butt' }]]

/** Icons from four sets side by side: Lucide data, Tabler data, a Lucide Solid component and Oriole's own shapes. */
export const Sources: Story = {
  args: { icon: lucide },
  render: () => (
    <main style={{ display: 'flex', 'flex-direction': 'column', gap: '12px' }}>
      <div style={{ display: 'flex', 'align-items': 'center', gap: '8px' }}>
        <Icon icon={lucide} aria-label="Lucide search" />
        <Icon icon={tablerFilter} aria-label="Tabler filter" />
        <Icon icon={tablerStar} filled aria-label="Tabler filled star" />
        <Icon icon={LucideSearch} aria-label="Lucide Solid search" />
        <Icon icon={orioleLayers} aria-label="Oriole layers" />
        <Icon icon={orioleFilter} aria-label="Oriole filter" />
      </div>
      <div style={{ display: 'flex', 'align-items': 'center', gap: '8px' }}>
        <Icon icon={lucide} size="lg" aria-label="Lucide search large" />
        <Icon icon={LucideSearch} size="lg" aria-label="Lucide Solid search large" />
        <Icon icon={orioleLayers} size="lg" aria-label="Oriole layers large" />
      </div>
    </main>
  ),
}

/** Decorative, aria-label and aria-labelledby treatments. */
export const Labelling: Story = {
  args: { icon: lucide },
  render: () => (
    <main style={{ display: 'flex', 'align-items': 'center', gap: '8px' }}>
      <Icon icon={lucide} data-slot="decorative" />
      <Icon icon={oriolePlus} aria-label="Add layer" />
      <span id="filter-label" style={{ 'font-size': '12px' }}>
        Filter rows
      </span>
      <Icon icon={orioleFilter} aria-labelledby="filter-label" />
    </main>
  ),
}

const swapSources: { name: string; icon: IconSource }[] = [
  { name: 'Lucide data', icon: lucide },
  { name: 'Lucide Solid component', icon: LucideSearch },
  { name: 'Oriole layers data', icon: orioleLayers },
]

/** Changing the icon prop swaps the drawing without leaving the old one behind. */
export const Swapping: Story = {
  args: { icon: lucide },
  render: () => {
    const [index, setIndex] = createSignal(0)
    return (
      <div style={{ display: 'flex', 'align-items': 'center', gap: '8px' }}>
        <Button onClick={() => setIndex((i) => (i + 1) % swapSources.length)}>Next icon</Button>
        <Icon icon={swapSources[index()]?.icon ?? lucide} aria-label="Swappable icon" />
      </div>
    )
  },
}

function LoaderIcon() {
  const loader = useBuiltInIcon('loader')
  return <Icon icon={loader()} data-slot="loader" style={{ margin: '0 auto' }} />
}

function CheckIcon() {
  const check = useBuiltInIcon('check')
  return <Icon icon={check()} data-slot="check" style={{ margin: '0 auto' }} />
}

function ChevronIcon() {
  const chevronRight = useBuiltInIcon('chevronRight')
  return <Icon icon={chevronRight()} data-slot="chevron" style={{ margin: '0 auto' }} />
}

// Replacement shapes an app might supply: a boxed check mark and an hourglass.
const customCheck: IconData = [
  ['rect', { x: 3, y: 3, width: 18, height: 18, rx: 3 }],
  ['path', { d: 'M7 12L10.5 15.5L17 9', 'stroke-linecap': 'butt' }],
]
const customLoader: IconData = [
  [
    'path',
    {
      d: 'M6 3H18M6 21H18M7 3V6C7 9 10 10 12 12C14 14 17 15 17 18V21M17 3V6C17 9 14 10 12 12C10 14 7 15 7 18V21',
    },
  ],
]

const iconCell = { padding: 'var(--ptp-space-1) var(--ptp-space-2)' } as const

function ReplacementRow(props: { scope: 'default' | 'parent' | 'child'; label: string }) {
  return (
    <tr data-region={props.scope}>
      <th
        scope="row"
        style={{
          'text-align': 'left',
          'font-weight': '500',
          'padding-inline-end': 'var(--ptp-space-3)',
        }}
      >
        {props.label}
      </th>
      <td style={iconCell}>
        <LoaderIcon />
      </td>
      <td style={iconCell}>
        <CheckIcon />
      </td>
      <td style={iconCell}>
        <ChevronIcon />
      </td>
    </tr>
  )
}

/** OrioleProvider replaces built-in icons by name for its subtree; unset names keep the default. */
export const BuiltInReplacements: Story = {
  args: { icon: lucide },
  render: () => {
    const [override, setOverride] = createSignal(true)
    const custom: Partial<BuiltInIcons> = { check: customCheck }
    return (
      <main style={{ display: 'grid', gap: 'var(--ptp-space-3)', 'justify-items': 'start' }}>
        <table style={{ 'border-collapse': 'collapse' }}>
          <caption
            style={{
              'text-align': 'left',
              'font-weight': '600',
              'padding-bottom': 'var(--ptp-space-2)',
            }}
          >
            Built-in icons by provider scope
          </caption>
          <thead>
            <tr>
              <td />
              <th scope="col" style={iconCell}>
                Loader
              </th>
              <th scope="col" style={iconCell}>
                Check
              </th>
              <th scope="col" style={iconCell}>
                Chevron
              </th>
            </tr>
          </thead>
          <tbody>
            <ReplacementRow scope="default" label="Defaults" />
            <OrioleProvider icons={custom}>
              <ReplacementRow scope="parent" label="Parent provider" />
              <OrioleProvider icons={override() ? { loader: customLoader } : {}}>
                <ReplacementRow scope="child" label="Nested provider" />
              </OrioleProvider>
            </OrioleProvider>
          </tbody>
        </table>
        <Button
          aria-pressed={override() ? 'true' : 'false'}
          onClick={() => setOverride((on) => !on)}
        >
          Toggle loader override
        </Button>
      </main>
    )
  },
}
