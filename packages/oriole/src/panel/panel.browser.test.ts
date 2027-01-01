import { within } from '@solidjs/testing-library'
import axe from 'axe-core'
import { composeStories } from 'storybook-solidjs-vite'
import { afterEach, describe, expect, it } from 'vitest'
import * as stories from './panel.stories'

const { Composed, HeaderOnly, NestedDensity } = composeStories(stories)

const matrices = [
  { theme: 'dark', density: 'compact', bodyPadding: '12px', headerHeight: '36px' },
  { theme: 'dark', density: 'comfortable', bodyPadding: '16px', headerHeight: '42px' },
  { theme: 'light', density: 'compact', bodyPadding: '12px', headerHeight: '36px' },
  { theme: 'light', density: 'comfortable', bodyPadding: '16px', headerHeight: '42px' },
] as const

afterEach(() => {
  document.body.innerHTML = ''
})

describe('Panel Composed story', () => {
  for (const { theme, density, bodyPadding, headerHeight } of matrices) {
    it(`renders and passes axe in ${theme}/${density}`, async () => {
      await Composed.run({ globals: { theme, density } })
      const canvas = within(document.body)

      const panels = document.querySelectorAll('[data-scope="panel"][data-part="root"]')
      expect(panels).toHaveLength(2)
      const [composed, bodyOnly] = panels

      for (const panel of panels) {
        expect(panel.tagName).toBe('SECTION')
        const style = getComputedStyle(panel)
        expect(style.borderRadius).toBe('4px')
        expect(style.boxShadow).toBe('none')
        expect(style.borderWidth).toBe('1px')
      }

      const header = composed?.querySelector('[data-scope="panel"][data-part="header"]')
      expect(header).not.toBeNull()
      expect(header?.tagName).toBe('HEADER')
      const headerStyle = getComputedStyle(header as Element)
      expect(headerStyle.fontSize).toBe('16px')
      expect(headerStyle.fontWeight).toBe('600')
      expect(headerStyle.borderBottomWidth).toBe('1px')
      expect(headerStyle.minHeight).toBe(headerHeight)

      // Header slots: an icon before the title, an action at the end.
      expect(header?.querySelector('[data-scope="icon"][data-part="root"]')).not.toBeNull()
      canvas.getByRole('button', { name: 'Add layer' })

      for (const body of document.querySelectorAll('[data-scope="panel"][data-part="body"]')) {
        expect(body.tagName).toBe('DIV')
        expect(getComputedStyle(body).padding).toBe(bodyPadding)
      }
      expect(bodyOnly?.querySelector('[data-scope="panel"][data-part="header"]')).toBeNull()

      expect((await axe.run(document.body)).violations).toEqual([])
    })
  }

  it('uses the surface token as its background', async () => {
    await Composed.run({ globals: { theme: 'dark', density: 'compact' } })
    const preview = document.querySelector('.oriole-preview') as HTMLElement
    const probe = document.createElement('div')
    probe.style.background = 'var(--ptp-color-surface)'
    preview.append(probe)

    const panel = document.querySelector('[data-scope="panel"][data-part="root"]') as Element
    expect(getComputedStyle(panel).backgroundColor).toBe(getComputedStyle(probe).backgroundColor)
  })
})

describe('Panel NestedDensity story', () => {
  it('inherits padding from the nearest density boundary and passes axe', async () => {
    await NestedDensity.run({ globals: { theme: 'light', density: 'comfortable' } })
    const canvas = within(document.body)

    expect(getComputedStyle(canvas.getByText('Comfortable body')).padding).toBe('16px')
    expect(getComputedStyle(canvas.getByText('Compact body')).padding).toBe('12px')

    expect((await axe.run(document.body)).violations).toEqual([])
  })
})

describe('Panel HeaderOnly story', () => {
  it('renders a header without a body and passes axe', async () => {
    await HeaderOnly.run({ globals: { theme: 'dark', density: 'compact' } })

    const panel = document.querySelector('[data-scope="panel"][data-part="root"]')
    expect(panel).not.toBeNull()
    const header = panel?.querySelector('[data-scope="panel"][data-part="header"]')
    if (!header) throw new Error('Expected a panel header')
    expect(getComputedStyle(header).borderBottomWidth).toBe('0px')
    expect(panel?.querySelector('[data-scope="panel"][data-part="body"]')).toBeNull()

    expect((await axe.run(document.body)).violations).toEqual([])
  })
})
