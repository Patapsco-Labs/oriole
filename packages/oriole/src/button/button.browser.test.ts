import { within } from '@solidjs/testing-library'
import axe from 'axe-core'
import { composeStories } from 'storybook-solidjs-vite'
import { afterEach, describe, expect, it } from 'vitest'
import { server, userEvent } from 'vitest/browser'
import * as stories from './button.stories'

const { Solid } = composeStories(stories)

const matrices = [
  { theme: 'dark', density: 'compact', height: '24px' },
  { theme: 'dark', density: 'comfortable', height: '30px' },
  { theme: 'light', density: 'compact', height: '24px' },
  { theme: 'light', density: 'comfortable', height: '30px' },
] as const

afterEach(() => {
  document.body.innerHTML = ''
})

describe('Button Solid story', () => {
  for (const { theme, density, height } of matrices) {
    it(`renders and passes axe in ${theme}/${density}`, async () => {
      await Solid.run({ globals: { theme, density } })
      const canvas = within(document.body)

      const preview = document.querySelector('.oriole-preview')
      expect(preview?.getAttribute('data-ptp-theme')).toBe(theme)
      expect(preview?.getAttribute('data-ptp-density')).toBe(density)

      const defaultButton = canvas.getByRole('button', { name: 'Default' })
      const primaryButton = canvas.getByRole('button', { name: 'Primary' })
      const defaultDisabled = canvas.getByRole('button', { name: 'Default disabled' })
      canvas.getByRole('button', { name: 'Primary disabled' })

      expect(defaultButton.dataset.intent).toBe('none')
      expect(primaryButton.dataset.intent).toBe('primary')
      expect(defaultDisabled).toHaveProperty('disabled', true)

      expect(getComputedStyle(defaultButton).height).toBe(height)
      expect(getComputedStyle(primaryButton).height).toBe(height)
      expect(getComputedStyle(defaultButton).backgroundColor).not.toBe(
        getComputedStyle(primaryButton).backgroundColor,
      )

      expect((await axe.run(document.body)).violations).toEqual([])
    })
  }

  it('changes the primary surface on hover', async () => {
    await Solid.run({ globals: { theme: 'dark', density: 'compact' } })
    const primary = within(document.body).getByRole('button', { name: /^Primary$/ })
    const background = getComputedStyle(primary).backgroundColor
    await userEvent.hover(primary)
    await expect.poll(() => getComputedStyle(primary).backgroundColor).not.toBe(background)
  })

  it('moves focus by keyboard with a visible outline and activates on Enter', async () => {
    await Solid.run({ globals: { theme: 'dark', density: 'compact' } })
    const canvas = within(document.body)
    const defaultButton = canvas.getByRole('button', { name: 'Default' })

    if (server.browser === 'webkit') {
      // Playwright's WebKit cannot move focus with the Tab key (full keyboard access
      // has no automation API), so place focus directly; Enter still sends a real key.
      defaultButton.focus()
      expect(document.activeElement).toBe(defaultButton)
    } else {
      await userEvent.tab()
      expect(document.activeElement).toBe(defaultButton)
      expect(getComputedStyle(defaultButton).outlineStyle).toBe('solid')
    }

    await userEvent.keyboard('{Enter}')
    expect(Solid.args.onClick).toHaveBeenCalledOnce()

    if (server.browser !== 'webkit') {
      // Disabled buttons are not in the tab order, so focus moves straight to Primary.
      await userEvent.tab()
      expect(document.activeElement).toBe(canvas.getByRole('button', { name: 'Primary' }))
    }
  })
})
