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

    const { elementProps, machineProps } = useOrioleProps(props, {
      defaults: { intent: 'none', variant: 'solid', size: 'md' },
    })

    expect(Object.keys(machineProps)).toEqual([])
    expect(elementProps.class).toBe('extra')
    expect(elementProps.style).toBe(style)
    expect(elementProps.ref).toBe(ref)
    expect(elementProps.name).toBe('action')
    expect(elementProps.disabled).toBe(true)
    expect(elementProps).not.toHaveProperty('intent')
    expect(elementProps).not.toHaveProperty('variant')
    expect(elementProps).not.toHaveProperty('size')
    expect(elementProps['data-intent']).toBe('primary')
    expect(elementProps['data-variant']).toBe('outline')
    expect(elementProps['data-size']).toBe('lg')
  })

  it('falls back to defaults when a visual prop is undefined and lets an explicit prop win', () => {
    const defaults = { intent: 'none', variant: 'solid', size: 'md' } as const
    const bare: OrioleVisualProps & { name: string } = { name: 'a' }

    const defaulted = useOrioleProps(bare, { defaults }).elementProps
    expect(defaulted['data-intent']).toBe('none')
    expect(defaulted['data-variant']).toBe('solid')
    expect(defaulted['data-size']).toBe('md')

    const explicit = { intent: 'danger', variant: 'minimal', size: 'lg' } as const
    const overridden = useOrioleProps(explicit, { defaults }).elementProps
    expect(overridden['data-intent']).toBe('danger')
    expect(overridden['data-variant']).toBe('minimal')
    expect(overridden['data-size']).toBe('lg')
  })

  it('only translates visual props with a declared default', () => {
    const props = {
      intent: 'primary',
      variant: 'outline',
      size: 'lg',
      'data-variant': 'custom',
    } as const
    const { elementProps } = useOrioleProps(props, { defaults: { intent: 'none' } })

    expect(elementProps['data-intent']).toBe('primary')
    expect(elementProps['data-variant']).toBe('custom')
    expect(elementProps).not.toHaveProperty('data-size')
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

    const { elementProps } = useOrioleProps(props, {
      defaults: { intent: 'none', variant: 'solid', size: 'md' },
    })
    expect(elementProps['data-intent']).toBe('primary')
    expect(elementProps['data-variant']).toBe('outline')
    expect(elementProps['data-size']).toBe('lg')
    expect(elementProps.class).toBe('stage-one')

    intent = 'success'
    variant = 'minimal'
    size = 'md'
    cls = 'stage-two'
    expect(elementProps['data-intent']).toBe('success')
    expect(elementProps['data-variant']).toBe('minimal')
    expect(elementProps['data-size']).toBe('md')
    expect(elementProps.class).toBe('stage-two')

    intent = undefined
    variant = undefined
    size = undefined
    expect(elementProps['data-intent']).toBe('none')
    expect(elementProps['data-variant']).toBe('solid')
    expect(elementProps['data-size']).toBe('md')
  })

  it('routes declared state and wrapped callbacks separately from element attributes', () => {
    type Details = { checked: boolean; source: string }
    const first = vi.fn<(checked: boolean, details: Details) => void>()
    const second = vi.fn<(checked: boolean, details: Details) => void>()
    const onClick = vi.fn()
    let current: typeof first | undefined = first
    let checked = false
    const props = {
      onClick,
      'data-probe': 'switch',
      defaultChecked: true,
      get checked() {
        return checked
      },
      get onCheckedChange() {
        return current
      },
    }

    const { elementProps, machineProps } = useOrioleProps(props, {
      machineKeys: ['checked', 'defaultChecked'],
      callbacks: { onCheckedChange: 'checked' },
    })

    // Declared state goes to the machine bundle; a native handler and other
    // attributes stay with the element.
    expect(elementProps['data-probe']).toBe('switch')
    expect(elementProps.onClick).toBe(onClick)
    expect(elementProps).not.toHaveProperty('checked')
    expect(elementProps).not.toHaveProperty('defaultChecked')
    expect(elementProps).not.toHaveProperty('onCheckedChange')

    expect(machineProps.checked).toBe(false)
    expect(machineProps.defaultChecked).toBe(true)
    expect(machineProps).not.toHaveProperty('onClick')
    expect(machineProps).not.toHaveProperty('data-probe')
    expect(machineProps).not.toHaveProperty('data-size')

    checked = true
    expect(machineProps.checked).toBe(true)
    checked = false

    // Ark calls the wrapper with its details object; the Oriole callback gets
    // the value first and the same details second.
    const details: Details = { checked: false, source: 'keyboard' }
    machineProps.onCheckedChange(details)
    expect(first).toHaveBeenCalledWith(false, details)
    expect(first.mock.calls[0]?.[1]).toBe(details)

    current = second
    machineProps.onCheckedChange({ checked: true, source: 'pointer' })
    expect(second).toHaveBeenCalledWith(
      true,
      expect.objectContaining({ checked: true, source: 'pointer' }),
    )
    expect(first).toHaveBeenCalledTimes(1)

    current = undefined
    expect(() => machineProps.onCheckedChange({ checked: true, source: 'program' })).not.toThrow()
    expect(second).toHaveBeenCalledTimes(1)
  })
})
