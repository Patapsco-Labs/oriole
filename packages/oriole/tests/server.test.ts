import * as components from '@patapsco/oriole'
import { Button } from '@patapsco/oriole/button'
import { renderToString } from '@solidjs/web'
import { createComponent } from 'solid-js'
import { describe, expect, it } from 'vitest'

const fixtures = {
  Button: () =>
    createComponent(Button, {
      children: 'Save changes',
      intent: 'primary',
      disabled: true,
      name: 'action',
    }),
} satisfies Record<keyof typeof components, () => unknown>

describe('server rendering', () => {
  it('runs in Node without a DOM', () => {
    expect(typeof document).toBe('undefined')
    expect(typeof window).toBe('undefined')
  })

  it('has a fixture for every public export', () => {
    expect(Object.keys(fixtures).sort()).toEqual(Object.keys(components).sort())
  })

  it('renders every component to markup without a DOM', () => {
    for (const [name, fixture] of Object.entries(fixtures)) {
      const markup = renderToString(fixture)
      expect(markup.length, `${name} produced no markup`).toBeGreaterThan(0)
    }
  })

  it('renders Button with Oriole part names and native attributes', () => {
    const markup = renderToString(fixtures.Button)
    expect(markup).toContain('<button')
    expect(markup).toContain('type="button"')
    expect(markup).toContain('data-scope="button"')
    expect(markup).toContain('data-part="root"')
    expect(markup).toContain('data-intent="primary"')
    expect(markup).toContain('data-variant="solid"')
    expect(markup).toContain('data-size="md"')
    expect(markup).toContain('disabled')
    expect(markup).toContain('name="action"')
    expect(markup).toContain('Save changes')
  })

  it('exposes Button directly without a redundant Root alias', () => {
    expect(Button).not.toHaveProperty('Root')
  })

  it('exposes the same Button from the root and subpath entries', () => {
    expect(components.Button).toBe(Button)
  })
})
