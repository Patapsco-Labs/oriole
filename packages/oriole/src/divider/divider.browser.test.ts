import { within } from '@solidjs/testing-library'
import axe from 'axe-core'
import { composeStories } from 'storybook-solidjs-vite'
import { afterEach, describe, expect, it } from 'vitest'
import { cdp, server } from 'vitest/browser'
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

function backgroundColor(value: string) {
  const preview = document.querySelector('.oriole-preview') as HTMLElement
  const probe = document.createElement('div')
  probe.style.forcedColorAdjust = 'none'
  probe.style.background = value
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
      expect(horizontalStyle.backgroundColor).toBe(
        backgroundColor('var(--ptp-color-border-subtle)'),
      )
      for (const separator of vertical) {
        expect(getComputedStyle(separator).backgroundColor).toBe(
          backgroundColor('var(--ptp-color-border)'),
        )
        expect(getComputedStyle(separator).backgroundColor).not.toBe(
          horizontalStyle.backgroundColor,
        )
      }

      expect((await axe.run(document.body)).violations).toEqual([])
    })
  }
})

describe('Divider forced colors', () => {
  // CDP media emulation exists only in Chromium.
  it.skipIf(server.browser !== 'chromium')(
    'keeps both orientations visible in forced colors',
    async () => {
      const session = cdp()
      try {
        await session.send('Emulation.setEmulatedMedia', {
          features: [{ name: 'forced-colors', value: 'active' }],
        })
        await Orientations.run({ globals: { theme: 'light', density: 'compact' } })
        expect(matchMedia('(forced-colors: active)').matches).toBe(true)

        const ink = backgroundColor('CanvasText')
        expect(ink).not.toBe(backgroundColor('Canvas'))

        const separators = within(document.body).getAllByRole('separator')
        expect(separators).toHaveLength(3)
        const [horizontal, ...vertical] = separators
        if (!horizontal || vertical.length !== 2) {
          throw new Error('expected one horizontal and two vertical separators')
        }
        expect(horizontal.dataset.orientation).toBe('horizontal')
        for (const separator of vertical) {
          expect(separator.dataset.orientation).toBe('vertical')
        }
        for (const separator of separators) {
          expect(getComputedStyle(separator).backgroundColor).toBe(ink)
        }
      } finally {
        await session.send('Emulation.setEmulatedMedia', { features: [] })
      }
    },
  )
})

describe('Divider Tuned story', () => {
  it('lets --ori-divider-color override the line color', async () => {
    await Tuned.run({ globals: { theme: 'dark', density: 'compact' } })
    const divider = document.querySelector('[data-scope="divider"][data-part="root"]') as Element
    expect(getComputedStyle(divider).backgroundColor).toBe(
      backgroundColor('var(--ptp-color-border-strong)'),
    )
  })
})
