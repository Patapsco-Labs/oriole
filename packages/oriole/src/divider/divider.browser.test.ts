import { within } from '@solidjs/testing-library'
import axe from 'axe-core'
import { composeStories } from 'storybook-solidjs-vite'
import { afterEach, describe, expect, it } from 'vitest'
import * as stories from './divider.stories'

const { Orientations, Tuned } = composeStories(stories)

const matrices = [
  { theme: 'dark', density: 'compact' },
  { theme: 'dark', density: 'comfortable' },
  { theme: 'light', density: 'compact' },
  { theme: 'light', density: 'comfortable' },
] as const

afterEach(() => {
  document.body.innerHTML = ''
})

function tokenColor(name: string) {
  const preview = document.querySelector('.oriole-preview') as HTMLElement
  const probe = document.createElement('div')
  probe.style.background = `var(${name})`
  preview.append(probe)
  const color = getComputedStyle(probe).backgroundColor
  probe.remove()
  return color
}

describe('Divider Orientations story', () => {
  for (const { theme, density } of matrices) {
    it(`renders and passes axe in ${theme}/${density}`, async () => {
      await Orientations.run({ globals: { theme, density } })

      const separators = within(document.body).getAllByRole('separator')
      expect(separators).toHaveLength(3)
      for (const separator of separators) {
        expect(separator.tagName).toBe('HR')
        expect(separator.dataset.scope).toBe('divider')
        expect(separator.dataset.part).toBe('root')
      }

      const [horizontal, ...vertical] = separators
      if (!horizontal || vertical.length !== 2) {
        throw new Error('expected one horizontal and two vertical separators')
      }
      expect(horizontal.dataset.orientation).toBe('horizontal')
      expect(horizontal).not.toHaveAttribute('aria-orientation')
      for (const separator of vertical) {
        expect(separator.dataset.orientation).toBe('vertical')
        expect(separator).toHaveAttribute('aria-orientation', 'vertical')
      }

      const horizontalStyle = getComputedStyle(horizontal)
      expect(horizontalStyle.height).toBe('1px')
      for (const separator of vertical) {
        expect(getComputedStyle(separator).width).toBe('1px')
      }

      // Vertical uses the stronger border token; horizontal the subtle one.
      expect(horizontalStyle.backgroundColor).toBe(tokenColor('--ptp-color-border-subtle'))
      for (const separator of vertical) {
        expect(getComputedStyle(separator).backgroundColor).toBe(tokenColor('--ptp-color-border'))
        expect(getComputedStyle(separator).backgroundColor).not.toBe(
          horizontalStyle.backgroundColor,
        )
      }

      expect((await axe.run(document.body)).violations).toEqual([])
    })
  }
})

describe('Divider Tuned story', () => {
  it('lets --ori-divider-color override the line color', async () => {
    await Tuned.run({ globals: { theme: 'dark', density: 'compact' } })
    const divider = document.querySelector('[data-scope="divider"][data-part="root"]') as Element
    expect(getComputedStyle(divider).backgroundColor).toBe(tokenColor('--ptp-color-border-strong'))
  })
})
