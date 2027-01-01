import { within } from '@solidjs/testing-library'
import axe from 'axe-core'
import { flush } from 'solid-js'
import { composeStories } from 'storybook-solidjs-vite'
import { afterEach, describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import * as stories from './icon.stories'

const { Sources, Labelling, Swapping, BuiltInReplacements } = composeStories(stories)

const matrices = [
  { theme: 'dark', density: 'compact' },
  { theme: 'dark', density: 'comfortable' },
  { theme: 'light', density: 'compact' },
  { theme: 'light', density: 'comfortable' },
] as const

const SVG_NS = 'http://www.w3.org/2000/svg'

afterEach(() => {
  document.body.innerHTML = ''
})

function svgIn(root: Element) {
  const svg = root.querySelector('svg')
  expect(svg, `${root.tagName} holds no svg`).not.toBeNull()
  return svg as SVGSVGElement
}

describe('Icon Sources story', () => {
  for (const { theme, density } of matrices) {
    it(`renders all sources and passes axe in ${theme}/${density}`, async () => {
      await Sources.run({ globals: { theme, density } })
      const canvas = within(document.body)

      const names = [
        'Lucide search',
        'Tabler filter',
        'Tabler filled star',
        'Lucide Solid search',
        'Oriole layers',
        'Oriole filter',
        'Lucide search large',
        'Lucide Solid search large',
        'Oriole layers large',
      ]
      const slots = names.map((name) => canvas.getByRole('img', { name }))
      expect(slots).toHaveLength(9)
      for (const slot of slots) {
        expect(slot.tagName).toBe('SPAN')
        expect(slot.dataset.scope).toBe('icon')
        expect(slot.dataset.part).toBe('root')
        expect(slot).not.toHaveAttribute('aria-hidden')
        const svg = svgIn(slot)
        expect(svg.namespaceURI).toBe(SVG_NS)
        expect(svg.getAttribute('viewBox')).toBe('0 0 24 24')
        expect(svg.getAttribute('aria-hidden')).toBe('true')
      }

      expect((await axe.run(document.body)).violations).toEqual([])
    })
  }

  it('sizes md and lg from the icon tokens for data and component icons', async () => {
    await Sources.run({ globals: { theme: 'dark', density: 'compact' } })
    const canvas = within(document.body)

    for (const name of ['Lucide search', 'Lucide Solid search', 'Oriole layers']) {
      const slot = canvas.getByRole('img', { name })
      expect(slot.dataset.size).toBe('md')
      expect(getComputedStyle(slot).width).toBe('16px')
      expect(getComputedStyle(slot).height).toBe('16px')
      expect(getComputedStyle(svgIn(slot)).width).toBe('16px')
      expect(getComputedStyle(svgIn(slot)).height).toBe('16px')
    }
    for (const name of [
      'Lucide search large',
      'Lucide Solid search large',
      'Oriole layers large',
    ]) {
      const slot = canvas.getByRole('img', { name })
      expect(slot.dataset.size).toBe('lg')
      expect(getComputedStyle(slot).width).toBe('20px')
      expect(getComputedStyle(slot).height).toBe('20px')
      expect(getComputedStyle(svgIn(slot)).width).toBe('20px')
      expect(getComputedStyle(svgIn(slot)).height).toBe('20px')
    }
  })

  it('renders icon data with the default stroke and namespace-aware nodes', async () => {
    await Sources.run({ globals: { theme: 'dark', density: 'compact' } })
    const canvas = within(document.body)

    const lucide = svgIn(canvas.getByRole('img', { name: 'Lucide search' }))
    expect(lucide.getAttribute('fill')).toBe('none')
    expect(lucide.getAttribute('stroke')).toBe('currentColor')
    expect(lucide.getAttribute('stroke-width')).toBe('2')
    expect(lucide.getAttribute('stroke-linecap')).toBe('round')
    expect(lucide.getAttribute('stroke-linejoin')).toBe('round')
    expect(lucide.querySelectorAll('path')).toHaveLength(1)
    expect(lucide.querySelectorAll('circle')).toHaveLength(1)
    for (const node of lucide.querySelectorAll('path, circle')) {
      expect(node.namespaceURI).toBe(SVG_NS)
    }

    const filled = svgIn(canvas.getByRole('img', { name: 'Tabler filled star' }))
    expect(filled.getAttribute('fill')).toBe('currentColor')
    expect(filled.getAttribute('stroke')).toBe('none')
  })

  it('lets a node override the svg defaults with its own attributes', async () => {
    await Sources.run({ globals: { theme: 'dark', density: 'compact' } })
    const canvas = within(document.body)

    const layers = svgIn(canvas.getByRole('img', { name: 'Oriole layers' }))
    const paths = layers.querySelectorAll('path')
    expect(paths).toHaveLength(2)
    expect(paths[0]?.getAttribute('fill')).toBe('currentColor')
    expect(paths[0]?.getAttribute('stroke')).toBe('none')
    expect(paths[1]?.getAttribute('stroke-linecap')).toBe('butt')

    const filter = svgIn(canvas.getByRole('img', { name: 'Oriole filter' }))
    expect(filter.querySelector('path')?.getAttribute('stroke-linecap')).toBe('butt')
  })
})

describe('Icon Labelling story', () => {
  it('hides decorative icons and names labeled ones', async () => {
    await Labelling.run({ globals: { theme: 'dark', density: 'compact' } })
    const canvas = within(document.body)

    const decorative = document.querySelector('[data-slot="decorative"]')
    expect(decorative).not.toBeNull()
    expect(decorative).toHaveAttribute('aria-hidden', 'true')
    expect(decorative).not.toHaveAttribute('role')
    expect(canvas.queryAllByRole('img')).toHaveLength(2)

    expect(canvas.getByRole('img', { name: 'Add layer' })).not.toBeNull()
    expect(canvas.getByRole('img', { name: 'Filter rows' })).not.toBeNull()

    expect((await axe.run(document.body)).violations).toEqual([])
  })
})

describe('Icon Swapping story', () => {
  it('swaps the drawing when the icon prop changes', async () => {
    await Swapping.run({ globals: { theme: 'dark', density: 'compact' } })
    const canvas = within(document.body)
    const slot = canvas.getByRole('img', { name: 'Swappable icon' })
    const next = canvas.getByRole('button', { name: 'Next icon' })

    // Lucide search data: a path and a circle.
    const initialSvg = svgIn(slot)
    expect(slot.querySelectorAll('svg')).toHaveLength(1)
    expect(initialSvg.querySelector('circle')).not.toBeNull()

    // Solid component: Lucide's own svg replaces the data-drawn one.
    await userEvent.click(next)
    flush()
    const componentSvg = svgIn(slot)
    expect(componentSvg).not.toBe(initialSvg)
    expect(initialSvg.isConnected).toBe(false)
    expect(slot.querySelectorAll('svg')).toHaveLength(1)
    expect(componentSvg.querySelector('circle')).not.toBeNull()

    // Oriole layers data: two paths, no circle; the earlier svg is gone too.
    await userEvent.click(next)
    flush()
    const layersSvg = svgIn(slot)
    expect(layersSvg).not.toBe(componentSvg)
    expect(componentSvg.isConnected).toBe(false)
    expect(slot.querySelectorAll('svg')).toHaveLength(1)
    expect(layersSvg.querySelector('circle')).toBeNull()
    expect(layersSvg.querySelectorAll('path')).toHaveLength(2)
  })
})

describe('Icon BuiltInReplacements story', () => {
  function pathOf(region: string, slot: string) {
    const scope = document.querySelector(`[data-region="${region}"]`)
    const icon = scope?.querySelector(`[data-slot="${slot}"] svg`)
    expect(icon, `${region}/${slot} has no svg`).not.toBeNull()
    return icon as SVGSVGElement
  }

  it('shares provider overrides with Icon across entries and inherits unset names', async () => {
    await BuiltInReplacements.run({ globals: { theme: 'dark', density: 'compact' } })
    const canvas = within(document.body)

    const table = canvas.getByRole('table', { name: 'Built-in icons by provider scope' })
    const rows = within(table)
    for (const label of ['Defaults', 'Parent provider', 'Nested provider']) {
      expect(rows.getByRole('rowheader', { name: label })).not.toBeNull()
    }

    // Fallback defaults without a provider.
    expect(pathOf('default', 'loader').querySelector('path')?.getAttribute('d')).toBe(
      'M12 3A9 9 0 1 1 3 12',
    )
    expect(pathOf('default', 'check').querySelector('path')?.getAttribute('d')).toBe(
      'M4 12.5L9.5 18L20 6.5',
    )
    expect(pathOf('default', 'chevron').querySelector('path')?.getAttribute('d')).toBe(
      'M8.5 5L15.5 12L8.5 19',
    )

    // The parent provider replaces only check, with a boxed check mark.
    const parentCheck = pathOf('parent', 'check')
    expect(parentCheck.querySelector('rect')).not.toBeNull()
    expect(parentCheck.querySelector('path')?.getAttribute('d')).toBe('M7 12L10.5 15.5L17 9')
    expect(pathOf('parent', 'loader').querySelector('path')?.getAttribute('d')).toBe(
      'M12 3A9 9 0 1 1 3 12',
    )
    expect(pathOf('parent', 'chevron').querySelector('path')?.getAttribute('d')).toBe(
      'M8.5 5L15.5 12L8.5 19',
    )

    // The nested provider replaces loader only for its subtree: the hourglass,
    // not the default arc. Check and chevron inherit the parent and defaults.
    const childLoader = pathOf('child', 'loader')
    expect(childLoader.querySelector('path')?.getAttribute('d')).toContain('M6 3H18')
    expect(childLoader.querySelector('path')?.getAttribute('d')).not.toContain('A9 9')
    const childCheck = pathOf('child', 'check')
    expect(childCheck.querySelector('rect')).not.toBeNull()
    expect(childCheck.querySelector('path')?.getAttribute('d')).toBe('M7 12L10.5 15.5L17 9')
    expect(pathOf('child', 'chevron').querySelector('path')?.getAttribute('d')).toBe(
      'M8.5 5L15.5 12L8.5 19',
    )

    // Flipping the provider input returns the child loader to the inherited default.
    const toggle = canvas.getByRole('button', { name: 'Toggle loader override', pressed: true })
    await userEvent.click(toggle)
    flush()
    expect(toggle).toHaveAttribute('aria-pressed', 'false')
    const inheritedLoader = pathOf('child', 'loader')
    expect(inheritedLoader.querySelector('path')?.getAttribute('d')).toBe('M12 3A9 9 0 1 1 3 12')
    expect(inheritedLoader.querySelectorAll('path')).toHaveLength(1)
    const preservedCheck = pathOf('child', 'check')
    expect(preservedCheck.querySelector('rect')).not.toBeNull()
    expect(preservedCheck.querySelector('path')?.getAttribute('d')).toBe('M7 12L10.5 15.5L17 9')

    expect((await axe.run(document.body)).violations).toEqual([])
  })
})
