import { useCollapsible } from '@ark-ui/solid/collapsible'
import { LocaleProvider } from '@ark-ui/solid/locale'
import { createSignal, For } from 'solid-js'
import { fn } from 'storybook/test'
import type { Meta, StoryObj } from 'storybook-solidjs-vite'
import { Button } from '../button'
import type { IconData } from '../icon'
import { OrioleProvider } from '../provider'
import { Collapsible, type CollapsibleOpenChangeDetails } from './collapsible'

const meta = {
  title: 'Components/Collapsible',
  component: Collapsible,
  // `trigger` is required, so this gives every story a value for it.
  args: { trigger: 'Group' },
} satisfies Meta<typeof Collapsible>

export default meta
type Story = StoryObj<typeof meta>

const columnStyle = {
  display: 'flex',
  'flex-direction': 'column',
  'align-items': 'stretch',
  gap: '4px',
  width: '240px',
} as const

const linksStyle = {
  display: 'grid',
  gap: '4px',
  'padding-block': '4px',
} as const

const linkStyle = {
  color: 'var(--ptp-color-primary-text)',
} as const

/** The design page's rows: an open group, a closed group and a disabled group. */
export const Design: Story = {
  args: { onOpenChange: fn() },
  render: (args) => (
    <main style={columnStyle}>
      <Collapsible {...args} defaultOpen trigger="Actions">
        <nav aria-label="Actions" style={linksStyle}>
          <a href="#button" style={linkStyle}>
            Button
          </a>
          <a href="#menu" style={linkStyle}>
            Menu
          </a>
        </nav>
      </Collapsible>
      <Collapsible {...args} trigger="Forms">
        <nav aria-label="Forms" style={linksStyle}>
          <a href="#switch" style={linkStyle}>
            Switch
          </a>
          <a href="#slider" style={linkStyle}>
            Slider
          </a>
        </nav>
      </Collapsible>
      <Collapsible {...args} disabled trigger="Disabled">
        <nav aria-label="Disabled" style={linksStyle}>
          <a href="#locked" style={linkStyle}>
            Locked link
          </a>
        </nav>
      </Collapsible>
    </main>
  ),
}

/**
 * A controlled group: the caller's signal owns `open`, so a `defaultOpen`
 * default never overrides an explicit `open={false}`, and outside changes
 * move the chevron.
 */
export const Controlled: Story = {
  args: { onOpenChange: fn() },
  render: (args) => {
    const [open, setOpen] = createSignal(false)
    return (
      <main style={columnStyle}>
        <Collapsible
          open={open()}
          defaultOpen
          onOpenChange={(value, details) => {
            args.onOpenChange?.(value, details)
            setOpen(value)
          }}
          trigger="Live updates"
        >
          <nav aria-label="Live updates" style={linksStyle}>
            <a href="#live" style={linkStyle}>
              Live link
            </a>
          </nav>
        </Collapsible>
        <Button onClick={() => setOpen(true)}>Open the group</Button>
      </main>
    )
  },
}

/** Parts-layer callbacks keep Ark's signature: the details object is the only argument. */
interface ComposedArgs {
  onOpenChange?: ((details: CollapsibleOpenChangeDetails) => void) | undefined
}

/**
 * The parts layer: styled Root, Trigger, Indicator and Content composed by
 * hand — the indicator gets custom children instead of the default chevron —
 * plus a RootProvider driven by Ark's `useCollapsible`.
 */
export const Composed = {
  args: { onOpenChange: fn() },
  render: (args: ComposedArgs) => {
    const provided = useCollapsible({ defaultOpen: true })
    return (
      <main style={columnStyle}>
        <Collapsible.Root onOpenChange={args.onOpenChange}>
          <Collapsible.Trigger>
            <Collapsible.Indicator aria-hidden="true">
              <span data-chevron="custom">»</span>
            </Collapsible.Indicator>
            Composed group
          </Collapsible.Trigger>
          <Collapsible.Content>
            <a href="#composed" style={linkStyle}>
              Composed link
            </a>
          </Collapsible.Content>
          <Collapsible.Context>
            {(api) => <p>{api().open ? 'Expanded' : 'Collapsed'}</p>}
          </Collapsible.Context>
        </Collapsible.Root>
        <Collapsible.RootProvider value={provided}>
          <Collapsible.Trigger>
            <Collapsible.Indicator aria-hidden="true">
              <span data-chevron="custom">»</span>
            </Collapsible.Indicator>
            Provided group
          </Collapsible.Trigger>
          <Collapsible.Content>
            <a href="#provided" style={linkStyle}>
              Provided link
            </a>
          </Collapsible.Content>
        </Collapsible.RootProvider>
      </main>
    )
  },
} satisfies StoryObj<Meta<ComposedArgs>>

/**
 * The parts layer's Content: mounted only while open through Ark's
 * `lazyMount` and `unmountOnExit`, and drawn as another element through
 * `render`, which gets the content's state.
 */
export const ContentMounting: Story = {
  render: () => (
    <main style={columnStyle}>
      <Collapsible.Root lazyMount unmountOnExit>
        <Collapsible.Trigger>On demand</Collapsible.Trigger>
        <Collapsible.Content style={{ 'scroll-margin-top': '4px' }}>
          <a href="#on-demand" style={linkStyle}>
            On demand link
          </a>
        </Collapsible.Content>
      </Collapsible.Root>
      <Collapsible.Root defaultOpen>
        <Collapsible.Trigger>Custom element</Collapsible.Trigger>
        <Collapsible.Content
          render={(props, state) => (
            <section
              {...props()}
              aria-label="Custom content"
              data-visible={String(state().visible)}
            >
              <a href="#custom" style={linkStyle}>
                Custom link
              </a>
            </section>
          )}
        />
      </Collapsible.Root>
    </main>
  ),
}

/**
 * Direction and growth: both text directions through Ark's `LocaleProvider`,
 * the prop layer's own `dir`, and a group whose content grows while open —
 * the extra rows must stay fully visible.
 */
export const Direction: Story = {
  render: () => {
    const [rows, setRows] = createSignal(2)
    return (
      <main style={columnStyle}>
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
              <section aria-label={`${direction} groups`}>
                <Collapsible trigger={`Closed ${direction}`}>
                  <a href={`#closed-${direction}`} style={linkStyle}>
                    Hidden {direction} link
                  </a>
                </Collapsible>
                <Collapsible defaultOpen trigger={`Open ${direction}`}>
                  <a href={`#open-${direction}`} style={linkStyle}>
                    Shown {direction} link
                  </a>
                </Collapsible>
              </section>
            </LocaleProvider>
          )}
        </For>
        <Collapsible dir="rtl" trigger="Prop direction">
          <a href="#prop-direction" style={linkStyle}>
            Prop link
          </a>
        </Collapsible>
        <Collapsible defaultOpen trigger="Growing">
          <nav aria-label="Growing" style={linksStyle}>
            <Button onClick={() => setRows((count) => count + 1)}>Add row</Button>
            <For each={Array.from({ length: rows() }, (_, i) => i + 1)}>
              {(row) => (
                <a href={`#row-${row}`} style={linkStyle}>
                  Row {row}
                </a>
              )}
            </For>
          </nav>
        </Collapsible>
      </main>
    )
  },
}

const markerChevron: IconData = [['path', { d: 'M7 4L17 12L7 20Z', fill: 'currentColor' }]]

/** `OrioleProvider` replaces the built-in `chevronRight` for a subtree; the trigger's name stays its text. */
export const IconOverride: Story = {
  render: () => (
    <main style={columnStyle}>
      <OrioleProvider icons={{ chevronRight: markerChevron }}>
        <Collapsible trigger="Provider icon">
          <a href="#override" style={linkStyle}>
            Override link
          </a>
        </Collapsible>
      </OrioleProvider>
    </main>
  ),
}
