import { Search as LucideSearch } from '@lucide/solid'
import filledNodes from '@tabler/icons/tabler-nodes-filled.json'
import outlineNodes from '@tabler/icons/tabler-nodes-outline.json'
import { Search as lucide } from 'lucide'
import { createSignal } from 'solid-js'
import type { Meta, StoryObj } from 'storybook-solidjs-vite'
import { Button } from '../button/button'
import { OrioleProvider, useBuiltInIcon } from '../oriole-provider'
import type { IconData, IconSource } from './icon'
import { Icon } from './icon'
import type { BuiltInIcons } from './index'

const meta = {
  title: 'Components/Icon',
  component: Icon,
} satisfies Meta<typeof Icon>

export default meta
type Story = StoryObj<typeof meta>

// The published Tabler JSON stores heterogeneous arrays; each entry is the
// [tag, attributes] pair IconData expects.
const tablerFilter = outlineNodes.filter as unknown as IconData
const tablerStar = filledNodes.star as unknown as IconData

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
  return <Icon icon={loader()} data-slot="loader" />
}

function CheckIcon() {
  const check = useBuiltInIcon('check')
  return <Icon icon={check()} data-slot="check" />
}

function ChevronIcon() {
  const chevronRight = useBuiltInIcon('chevronRight')
  return <Icon icon={chevronRight()} data-slot="chevron" />
}

const customCheck: IconData = [['path', { d: 'M1 2L9 22L23 3', 'stroke-linecap': 'butt' }]]
const customLoader: IconData = [['circle', { cx: '12', cy: '12', r: '9' }]]

/** OrioleProvider replaces built-in icons by name for its subtree; unset names keep the default. */
export const BuiltInReplacements: Story = {
  args: { icon: lucide },
  render: () => {
    const [override, setOverride] = createSignal(true)
    const custom: Partial<BuiltInIcons> = { check: customCheck }
    return (
      <div style={{ display: 'flex', 'flex-direction': 'column', gap: '12px' }}>
        <div data-region="default" style={{ display: 'flex', gap: '8px' }}>
          <LoaderIcon />
          <CheckIcon />
          <ChevronIcon />
        </div>
        <OrioleProvider icons={custom}>
          <div data-region="parent" style={{ display: 'flex', gap: '8px' }}>
            <LoaderIcon />
            <CheckIcon />
            <ChevronIcon />
            <OrioleProvider icons={override() ? { loader: customLoader } : {}}>
              <div data-region="child" style={{ display: 'flex', gap: '8px' }}>
                <LoaderIcon />
                <CheckIcon />
              </div>
            </OrioleProvider>
          </div>
        </OrioleProvider>
        <div>
          <Button onClick={() => setOverride((on) => !on)}>Toggle loader override</Button>
        </div>
      </div>
    )
  },
}
