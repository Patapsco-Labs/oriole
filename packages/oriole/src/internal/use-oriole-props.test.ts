import { describe, expect, it, vi } from 'vitest'
import { type OrioleVisualProps, useOrioleProps } from './use-oriole-props'

describe('useOrioleProps', () => {
  it('passes native attributes through unchanged and turns visual props into data attributes', () => {
    const style = { color: 'red' }
    const ref = (_el: HTMLButtonElement) => {}
    const props = {
      class: 'extra',
      style,
      ref,
      name: 'action',
      disabled: true,
      intent: 'primary' as const,
      variant: 'outline' as const,
      size: 'lg' as const,
    }

    const { rootProps } = useOrioleProps(props)

    expect(rootProps.class).toBe('extra')
    expect(rootProps.style).toBe(style)
    expect(rootProps.ref).toBe(ref)
    expect(rootProps.name).toBe('action')
    expect(rootProps.disabled).toBe(true)
    expect(rootProps).not.toHaveProperty('intent')
    expect(rootProps).not.toHaveProperty('variant')
    expect(rootProps).not.toHaveProperty('size')
    expect(rootProps['data-intent']).toBe('primary')
    expect(rootProps['data-variant']).toBe('outline')
    expect(rootProps['data-size']).toBe('lg')
  })

  it('falls back to defaults when a visual prop is undefined and lets an explicit prop win', () => {
    const defaults = { intent: 'none', variant: 'solid' } as const
    const bare: OrioleVisualProps & { name: string } = { name: 'a' }

    const defaulted = useOrioleProps(bare, { defaults }).rootProps
    expect(defaulted['data-intent']).toBe('none')
    expect(defaulted['data-variant']).toBe('solid')
    expect(defaulted['data-size']).toBe('md')

    const explicit = { intent: 'danger', variant: 'minimal', size: 'lg' } as const
    const overridden = useOrioleProps(explicit, { defaults }).rootProps
    expect(overridden['data-intent']).toBe('danger')
    expect(overridden['data-variant']).toBe('minimal')
    expect(overridden['data-size']).toBe('lg')
  })

  it('rereads changed props and restores the default when one becomes undefined', () => {
    let intent: OrioleVisualProps['intent'] = 'primary'
    let variant: OrioleVisualProps['variant'] = 'outline'
    let size: OrioleVisualProps['size'] = 'lg'
    let cls = 'stage-one'
    const props = {
      get intent() {
        return intent
      },
      get variant() {
        return variant
      },
      get size() {
        return size
      },
      get class() {
        return cls
      },
    }

    const { rootProps } = useOrioleProps(props, {
      defaults: { intent: 'none', variant: 'solid' },
    })
    expect(rootProps['data-intent']).toBe('primary')
    expect(rootProps['data-variant']).toBe('outline')
    expect(rootProps['data-size']).toBe('lg')
    expect(rootProps.class).toBe('stage-one')

    intent = 'success'
    variant = 'minimal'
    size = 'md'
    cls = 'stage-two'
    expect(rootProps['data-intent']).toBe('success')
    expect(rootProps['data-variant']).toBe('minimal')
    expect(rootProps['data-size']).toBe('md')
    expect(rootProps.class).toBe('stage-two')

    intent = undefined
    variant = undefined
    size = undefined
    expect(rootProps['data-intent']).toBe('none')
    expect(rootProps['data-variant']).toBe('solid')
    expect(rootProps['data-size']).toBe('md')
  })

  it('wraps value-first callbacks for Ark and keeps them off the root props', () => {
    type Details = { checked: boolean; source: string }
    const first = vi.fn<(checked: boolean, details: Details) => void>()
    const second = vi.fn<(checked: boolean, details: Details) => void>()
    const onClick = vi.fn()
    let current: typeof first | undefined = first
    const props = {
      onClick,
      get onCheckedChange() {
        return current
      },
    }

    const { rootProps, arkProps } = useOrioleProps(props, {
      callbacks: { onCheckedChange: 'checked' },
    })

    // A native handler passes through unchanged; the Oriole callback does not.
    expect(rootProps.onClick).toBe(onClick)
    expect(rootProps).not.toHaveProperty('onCheckedChange')

    // Ark calls the wrapper with its details object; the Oriole callback gets
    // the value first and the same details second.
    const details: Details = { checked: false, source: 'keyboard' }
    arkProps.onCheckedChange(details)
    expect(first).toHaveBeenCalledWith(false, details)
    expect(first.mock.calls[0]?.[1]).toBe(details)

    current = second
    arkProps.onCheckedChange({ checked: true, source: 'pointer' })
    expect(second).toHaveBeenCalledWith(
      true,
      expect.objectContaining({ checked: true, source: 'pointer' }),
    )
    expect(first).toHaveBeenCalledTimes(1)

    current = undefined
    expect(() => arkProps.onCheckedChange({ checked: true, source: 'program' })).not.toThrow()
    expect(second).toHaveBeenCalledTimes(1)
  })
})
