import * as components from '@patapsco/oriole'
import { Button } from '@patapsco/oriole/button'
import { Collapsible } from '@patapsco/oriole/collapsible'
import { Switch } from '@patapsco/oriole/switch'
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
  Collapsible: () =>
    createComponent(components.Collapsible, {
      trigger: 'Actions',
      defaultOpen: true,
      children: 'Group content',
    }),
  Divider: () => createComponent(components.Divider, { orientation: 'vertical' }),
  Icon: () =>
    createComponent(components.Icon, {
      icon: [['path', { d: 'M2 2L22 22' }]],
      'aria-label': 'Diagonal line',
    }),
  OrioleProvider: () =>
    createComponent(components.OrioleProvider, {
      children: 'Provider children',
    }),
  Panel: () =>
    createComponent(components.Panel, {
      children: [
        createComponent(components.Panel.Header, { children: 'Title' }),
        createComponent(components.Panel.Body, { children: 'Body copy' }),
      ],
    }),
  Switch: () =>
    createComponent(components.Switch, {
      children: 'Show labels',
      defaultChecked: true,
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

  it('renders a loading Button aria-disabled, busy and with the built-in loader icon', () => {
    const markup = renderToString(() =>
      createComponent(Button, { loading: true, children: 'Exporting' }),
    )
    expect(markup).toContain('aria-disabled="true"')
    expect(markup).toContain('aria-busy="true"')
    expect(markup).not.toMatch(/<button[^>]*\sdisabled(?:[\s=>])/)
    expect(markup).toContain('data-spin')
    expect(markup).toContain('d="M12 3A9 9 0 1 1 3 12"')
    expect(markup).toContain('Exporting')
  })

  it('exposes Button directly without a redundant Root alias', () => {
    expect(Button).not.toHaveProperty('Root')
  })

  it('renders Icon svg markup with Oriole part names and an accessible name', () => {
    const markup = renderToString(fixtures.Icon)
    expect(markup).toContain('data-scope="icon"')
    expect(markup).toContain('data-part="root"')
    expect(markup).toContain('role="img"')
    expect(markup).toContain('aria-label="Diagonal line"')
    expect(markup).toContain('<svg')
    expect(markup).toContain('<path')
    expect(markup).toContain('d="M2 2L22 22"')
  })

  it('renders Panel with its header and body parts', () => {
    const markup = renderToString(fixtures.Panel)
    expect(markup).toContain('<section')
    expect(markup).toContain('data-scope="panel"')
    expect(markup).toContain('<header')
    expect(markup).toContain('data-part="header"')
    expect(markup).toContain('data-part="body"')
    expect(markup).toContain('Title')
    expect(markup).toContain('Body copy')
  })

  it('renders Divider with its orientation', () => {
    const markup = renderToString(fixtures.Divider)
    expect(markup).toContain('<hr')
    expect(markup).toContain('data-scope="divider"')
    expect(markup).toContain('data-orientation="vertical"')
    expect(markup).toContain('aria-orientation="vertical"')
  })

  it('renders OrioleProvider children', () => {
    const markup = renderToString(fixtures.OrioleProvider)
    expect(markup).toContain('Provider children')
  })

  it('renders Collapsible with Oriole part names, trigger text and open content', () => {
    const markup = renderToString(fixtures.Collapsible)
    expect(markup).toContain('data-scope="collapsible"')
    for (const part of ['root', 'trigger', 'indicator', 'content']) {
      expect(markup).toContain(`data-part="${part}"`)
    }
    expect(markup).toContain('data-state="open"')
    expect(markup).toContain('aria-expanded="true"')
    expect(markup).toContain('Actions')
    expect(markup).toContain('Group content')
    // The attribute itself: the decorative chevron is always `aria-hidden`.
    expect(markup).not.toMatch(/\shidden[\s=>]/)
  })

  it('renders Collapsible.Root closed when controlled open overrides defaultOpen', () => {
    const markup = renderToString(() =>
      createComponent(Collapsible.Root, {
        open: false,
        defaultOpen: true,
        get children() {
          return [
            createComponent(Collapsible.Trigger, { children: 'Actions' }),
            createComponent(Collapsible.Content, { children: 'Group content' }),
          ]
        },
      }),
    )
    expect(markup).toContain('aria-expanded="false"')
    expect(markup).toContain('data-state="closed"')
    expect(markup).toMatch(/\shidden[\s=>]/)
  })

  it('renders Switch with Oriole part names and its label text', () => {
    const markup = renderToString(fixtures.Switch)
    expect(markup).toContain('role="switch"')
    expect(markup).toContain('data-scope="switch"')
    for (const part of ['root', 'control', 'thumb', 'label', 'hidden-input']) {
      expect(markup).toContain(`data-part="${part}"`)
    }
    expect(markup).toContain('data-state="checked"')
    expect(markup).toContain('Show labels')
  })

  it('exposes the same Button from the root and subpath entries', () => {
    expect(components.Button).toBe(Button)
  })

  it('exposes the same Switch from the root and subpath entries', () => {
    expect(components.Switch).toBe(Switch)
  })

  it('exposes the same Collapsible from the root and subpath entries', () => {
    expect(components.Collapsible).toBe(Collapsible)
  })
})
