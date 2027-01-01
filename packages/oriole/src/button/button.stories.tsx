import { ChevronDown, Ellipsis, Plus, RefreshCw } from 'lucide'
import { createSignal, For } from 'solid-js'
import { fn } from 'storybook/test'
import type { Meta, StoryObj } from 'storybook-solidjs-vite'
import type { IconData } from '../icon'
import { OrioleProvider } from '../provider'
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

const intents = [
  ['none', 'Default'],
  ['primary', 'Primary'],
  ['success', 'Success'],
  ['warning', 'Warning'],
  ['danger', 'Danger'],
] as const
const variants = ['solid', 'outline', 'minimal'] as const
const sizes = [
  ['md', 'Medium'],
  ['lg', 'Large'],
] as const

/** The design's cross-product: every intent at every variant, at both sizes. */
export const Variants: Story = {
  render: () => (
    <div style={{ display: 'flex', 'flex-direction': 'column', gap: '16px' }}>
      <For each={sizes}>
        {([size, heading]) => (
          <section aria-labelledby={`variants-${size}`}>
            <h2 id={`variants-${size}`} style={{ margin: '0 0 8px', 'font-size': '14px' }}>
              {heading}
            </h2>
            <For each={variants}>
              {(variant) => (
                <div
                  style={{
                    display: 'flex',
                    'flex-wrap': 'wrap',
                    'align-items': 'center',
                    gap: '8px',
                    'margin-bottom': '8px',
                  }}
                >
                  <For each={intents}>
                    {([intent, label]) => (
                      <Button intent={intent} variant={variant} size={size}>
                        {label}
                      </Button>
                    )}
                  </For>
                </div>
              )}
            </For>
          </section>
        )}
      </For>
    </div>
  ),
}

/** Decorative icons before and after the label, and square icon-only buttons at md and lg. */
export const WithIcons: Story = {
  render: () => (
    <div style={{ display: 'flex', 'flex-wrap': 'wrap', 'align-items': 'center', gap: '8px' }}>
      <Button intent="primary" startIcon={Plus}>
        New layer
      </Button>
      <Button endIcon={ChevronDown}>Options</Button>
      <Button iconOnly startIcon={RefreshCw} aria-label="Refresh" />
      <Button iconOnly variant="minimal" size="lg" startIcon={Ellipsis} aria-label="More" />
    </div>
  ),
}

// An hourglass a provider might substitute for the built-in loader.
const customLoader: IconData = [
  [
    'path',
    {
      d: 'M6 3H18M6 21H18M7 3V6C7 9 10 10 12 12C14 14 17 15 17 18V21M17 3V6C17 9 14 10 12 12C10 14 7 15 7 18V21',
    },
  ],
]

/**
 * Loading marks the button `aria-disabled`/`aria-busy` and swaps the leading icon
 * for the spinner, while it stays focusable; a provider can replace the loader.
 */
export const Loading: Story = {
  render: () => {
    const [exporting, setExporting] = createSignal(false)
    const [clicks, setClicks] = createSignal(0)
    const [submissions, setSubmissions] = createSignal(0)
    return (
      <div style={{ display: 'flex', 'flex-direction': 'column', gap: '12px' }}>
        <div style={{ display: 'flex', 'flex-wrap': 'wrap', 'align-items': 'center', gap: '8px' }}>
          <Button loading>Exporting</Button>
          <Button iconOnly loading startIcon={RefreshCw} aria-label="Exporting layers" />
          <Button disabled>Unavailable</Button>
        </div>
        <OrioleProvider icons={{ loader: customLoader }}>
          <div
            style={{ display: 'flex', 'flex-wrap': 'wrap', 'align-items': 'center', gap: '8px' }}
          >
            <Button loading>Importing</Button>
            <Button iconOnly loading aria-label="Importing layers" />
          </div>
        </OrioleProvider>
        <form
          aria-label="Export"
          style={{ display: 'flex', 'flex-wrap': 'wrap', 'align-items': 'center', gap: '8px' }}
          onSubmit={(event) => {
            event.preventDefault()
            setSubmissions((count) => count + 1)
          }}
        >
          <label>
            Layer name <input name="layer" />
          </label>
          <Button
            type="submit"
            loading={exporting()}
            onClick={() => setClicks((count) => count + 1)}
          >
            Export
          </Button>
          <Button onClick={() => setExporting((on) => !on)}>Toggle export</Button>
          <p style={{ margin: 0 }}>Activations: {clicks()}</p>
          <p style={{ margin: 0 }}>Submissions: {submissions()}</p>
        </form>
      </div>
    )
  },
}

/** Changing props updates the target's styling attributes; native attributes pass through to the root. */
export const Reactive: Story = {
  render: () => {
    const [intent, setIntent] = createSignal<'none' | 'danger'>('none')
    const [variant, setVariant] = createSignal<'solid' | 'outline'>('solid')
    const [size, setSize] = createSignal<'md' | 'lg'>('md')
    const [cls, setCls] = createSignal('stage-one')
    return (
      <div style={{ display: 'flex', 'flex-wrap': 'wrap', 'align-items': 'center', gap: '8px' }}>
        <Button
          onClick={() => {
            setIntent('danger')
            setVariant('outline')
            setSize('lg')
            setCls('stage-two')
          }}
        >
          Change target
        </Button>
        <Button
          intent={intent()}
          variant={variant()}
          size={size()}
          class={cls()}
          name="reactive-target"
          type="submit"
          style={{ 'letter-spacing': '1px' }}
          data-trace="retained"
          ref={(el) => {
            el.title = 'Ref saw the button'
          }}
        >
          Target
        </Button>
      </div>
    )
  },
}
