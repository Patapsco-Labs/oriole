import { within } from '@solidjs/testing-library'
import axe from 'axe-core'
import { flush } from 'solid-js'
import { composeStories } from 'storybook-solidjs-vite'
import { afterEach, describe, expect, it } from 'vitest'
import { server, userEvent } from 'vitest/browser'
import * as stories from './button.stories'

const { Solid, Variants, WithIcons, Loading, Reactive } = composeStories(stories)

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

const intentNames = ['none', 'primary', 'success', 'warning', 'danger'] as const
const variantNames = ['solid', 'outline', 'minimal'] as const

function buttonRoots(): HTMLButtonElement[] {
  return [
    ...document.querySelectorAll<HTMLButtonElement>('[data-scope="button"][data-part="root"]'),
  ]
}

function findButton(intent: string, variant: string, size: string): HTMLButtonElement {
  const match = buttonRoots().filter(
    (button) =>
      button.dataset.intent === intent &&
      button.dataset.variant === variant &&
      button.dataset.size === size,
  )
  expect(match, `${intent}/${variant}/${size}`).toHaveLength(1)
  return match[0] as HTMLButtonElement
}

/** Resolve a semantic token to a rendered color for comparison with computed styles. */
function painted(token: string): string {
  const probe = document.createElement('div')
  probe.style.backgroundColor = token
  document.body.append(probe)
  const color = getComputedStyle(probe).backgroundColor
  probe.remove()
  return color
}

describe('Button Variants story', () => {
  for (const { theme, density } of matrices) {
    const md = density === 'compact' ? '24px' : '30px'
    const lg = density === 'compact' ? '30px' : '40px'
    it(`renders the 30 intent × variant × size buttons and passes axe in ${theme}/${density}`, async () => {
      await Variants.run({ globals: { theme, density } })
      const canvas = within(document.body)
      canvas.getByRole('heading', { name: 'Medium' })
      canvas.getByRole('heading', { name: 'Large' })

      expect(buttonRoots()).toHaveLength(30)
      for (const intent of intentNames) {
        for (const variant of variantNames) {
          for (const [size, height] of [
            ['md', md],
            ['lg', lg],
          ] as const) {
            const button = findButton(intent, variant, size)
            expect(getComputedStyle(button).height).toBe(height)
            expect(
              Number.parseFloat(getComputedStyle(button).width),
              `${intent}/${variant}/${size} width`,
            ).toBeGreaterThanOrEqual(24)
          }
        }
      }

      expect((await axe.run(document.body)).violations).toEqual([])
    })
  }

  it('fills outline and minimal hovers with the intent tint', async () => {
    await Variants.run({ globals: { theme: 'dark', density: 'compact' } })
    for (const intent of ['primary', 'success', 'warning', 'danger'] as const) {
      for (const variant of ['outline', 'minimal'] as const) {
        const button = findButton(intent, variant, 'md')
        expect(getComputedStyle(button).backgroundColor).toBe('rgba(0, 0, 0, 0)')
        await userEvent.hover(button)
        await expect
          .poll(() => getComputedStyle(button).backgroundColor)
          .toBe(painted(`var(--ptp-color-${intent}-subtle)`))
      }
    }
  })

  it('keeps the neutral active surface off non-solid variants', async () => {
    await Variants.run({ globals: { theme: 'dark', density: 'compact' } })
    const minimal = findButton('none', 'minimal', 'md')
    const solid = findButton('none', 'solid', 'md')

    // Pressing a minimal button keeps its tint; the pressed solid one darkens.
    await userEvent.pointer({ target: minimal, keys: '[MouseLeft>]' })
    await expect
      .poll(() => getComputedStyle(minimal).backgroundColor)
      .toBe(painted('var(--ptp-color-surface-hover)'))
    await userEvent.pointer({ keys: '[/MouseLeft]' })

    await userEvent.pointer({ target: solid, keys: '[MouseLeft>]' })
    await expect
      .poll(() => getComputedStyle(solid).backgroundColor)
      .toBe(painted('var(--ptp-color-surface-active)'))
    await userEvent.pointer({ keys: '[/MouseLeft]' })
  })
})

describe('Button WithIcons story', () => {
  for (const theme of ['dark', 'light'] as const) {
    it(`renders decorative and icon-only buttons and passes axe in ${theme}`, async () => {
      await WithIcons.run({ globals: { theme, density: 'compact' } })
      const canvas = within(document.body)

      const newLayer = canvas.getByRole('button', { name: 'New layer' })
      const startIcon = newLayer.querySelector('[data-scope="icon"][data-part="root"]')
      expect(startIcon).not.toBeNull()
      expect(startIcon).toHaveAttribute('aria-hidden', 'true')
      expect(startIcon).toHaveAttribute('data-size', 'md')
      expect(getComputedStyle(startIcon as Element).width).toBe('16px')
      expect(getComputedStyle(startIcon as Element).height).toBe('16px')
      expect(newLayer.textContent).toBe('New layer')
      // The label text node sits after the start icon (comment markers aside).
      const newLayerLabel = [...newLayer.childNodes].find(
        (node) => node.nodeType === Node.TEXT_NODE && node.textContent === 'New layer',
      )
      expect(newLayerLabel).toBeDefined()
      expect(startIcon?.compareDocumentPosition(newLayerLabel as Node)).toBe(
        Node.DOCUMENT_POSITION_FOLLOWING,
      )

      const options = canvas.getByRole('button', { name: 'Options' })
      const endIcon = options.querySelector('[data-scope="icon"][data-part="root"]')
      expect(endIcon).not.toBeNull()
      expect(endIcon).toHaveAttribute('aria-hidden', 'true')
      expect(getComputedStyle(endIcon as Element).width).toBe('16px')
      const optionsLabel = [...options.childNodes].find(
        (node) => node.nodeType === Node.TEXT_NODE && node.textContent === 'Options',
      )
      expect(optionsLabel).toBeDefined()
      expect(endIcon?.compareDocumentPosition(optionsLabel as Node)).toBe(
        Node.DOCUMENT_POSITION_PRECEDING,
      )

      for (const [name, edge] of [
        ['Refresh', '24px'],
        ['More', '30px'],
      ] as const) {
        const iconOnly = canvas.getByRole('button', { name })
        expect(iconOnly).toHaveAttribute('data-icon-only')
        expect(iconOnly.textContent).toBe('')
        expect(iconOnly.querySelector('svg')).not.toBeNull()
        const box = getComputedStyle(iconOnly)
        expect(box.height).toBe(edge)
        expect(box.width).toBe(edge)
      }

      expect((await axe.run(document.body)).violations).toEqual([])
    })
  }
})

describe('Button Loading story', () => {
  it('stays focusable as aria-disabled and busy, and draws the loader a provider can replace', async () => {
    await Loading.run({ globals: { theme: 'dark', density: 'compact' } })
    const canvas = within(document.body)

    const exporting = canvas.getByRole('button', { name: 'Exporting' })
    expect(exporting).toHaveProperty('disabled', false)
    expect(exporting).toHaveAttribute('aria-disabled', 'true')
    expect(exporting).toHaveAttribute('aria-busy', 'true')
    const loader = exporting.querySelector('[data-scope="icon"][data-part="root"]')
    expect(loader).toHaveAttribute('data-spin')
    expect(exporting.querySelector('svg path')?.getAttribute('d')).toBe('M12 3A9 9 0 1 1 3 12')
    // The built-in spin takes 8 motion-token steps: 0.8s at the default 0.1s.
    expect(getComputedStyle(loader as Element).animationDuration).toBe('0.8s')

    // A pending button keeps its place in the tab order.
    exporting.focus()
    expect(document.activeElement).toBe(exporting)

    // The provider's replacement draws its own path.
    const importing = canvas.getByRole('button', { name: 'Importing' })
    const replacement = importing.querySelector('svg path')?.getAttribute('d')
    expect(replacement).not.toBe('M12 3A9 9 0 1 1 3 12')
    expect(replacement).toContain('M6 3H18')

    // Icon-only loading replaces all icon and text content with the loader —
    // the named refresh button draws a single svg: the built-in loader.
    const exportingLayers = canvas.getByRole('button', { name: 'Exporting layers' })
    expect(exportingLayers.querySelectorAll('svg')).toHaveLength(1)
    expect(exportingLayers.querySelector('svg path')?.getAttribute('d')).toBe(
      'M12 3A9 9 0 1 1 3 12',
    )
    for (const name of ['Exporting layers', 'Importing layers'] as const) {
      const iconOnly = canvas.getByRole('button', { name })
      expect(iconOnly).toHaveAttribute('data-icon-only')
      expect(iconOnly).toHaveAttribute('aria-busy', 'true')
      expect(iconOnly.textContent).toBe('')
    }
  })

  it('retains focus and blocks mouse, keyboard and implicit submit while loading', async () => {
    await Loading.run({ globals: { theme: 'dark', density: 'compact' } })
    const canvas = within(document.body)
    const exportButton = canvas.getByRole('button', { name: 'Export' }) as HTMLButtonElement
    const toggle = canvas.getByRole('button', { name: 'Toggle export' }) as HTMLButtonElement
    const input = canvas.getByRole('textbox', { name: 'Layer name' })
    const counter = (name: string) =>
      Number(canvas.getByText(new RegExp(`^${name}: `)).textContent?.split(': ')[1])

    // Control: while idle, a real Enter on the focused submit button
    // reaches the caller's click and submits the form.
    exportButton.focus()
    expect(document.activeElement).toBe(exportButton)
    await userEvent.keyboard('{Enter}')
    flush()
    expect(counter('Activations')).toBe(1)
    expect(counter('Submissions')).toBe(1)

    // Toggle loading without moving focus: a DOM click does not focus the toggle.
    toggle.click()
    flush()
    expect(document.activeElement).toBe(exportButton)
    expect(exportButton.disabled).toBe(false)
    expect(exportButton).toHaveAttribute('aria-disabled', 'true')
    expect(exportButton).toHaveAttribute('aria-busy', 'true')

    // Forced real click, Enter and Space on the focused button are all blocked;
    // force skips Playwright's aria-disabled actionability check so the guard
    // is exercised rather than bypassed.
    await userEvent.click(exportButton, { force: true })
    // WebKit does not focus buttons on mouse click; pin focus explicitly so the
    // keyboard presses below cannot bypass the guarded element.
    exportButton.focus()
    expect(document.activeElement).toBe(exportButton)
    await userEvent.keyboard('{Enter}')
    await userEvent.keyboard('{Space}')
    flush()
    expect(counter('Activations')).toBe(1)
    expect(counter('Submissions')).toBe(1)

    // Enter inside the form field fires implicit submission through this
    // submit button, so its guard cancels the submit as well.
    input.focus()
    await userEvent.keyboard('{Enter}')
    flush()
    expect(counter('Activations')).toBe(1)
    expect(counter('Submissions')).toBe(1)

    // Back to idle: focus returns to Export before toggling and survives.
    exportButton.focus()
    toggle.click()
    flush()
    expect(document.activeElement).toBe(exportButton)
    expect(exportButton).not.toHaveAttribute('aria-disabled')
    expect(exportButton).not.toHaveAttribute('aria-busy')
    expect(exportButton.querySelector('svg')).toBeNull()
    expect(exportButton.textContent).toBe('Export')

    // Idle activation is restored: Space on the focused button (this also proves
    // the '{Space}' key mapping actually reaches a real click) ...
    await userEvent.keyboard('{Space}')
    flush()
    expect(counter('Activations')).toBe(2)
    expect(counter('Submissions')).toBe(2)

    // ... and implicit submission works again through the same button.
    input.focus()
    await userEvent.keyboard('{Enter}')
    flush()
    expect(counter('Activations')).toBe(3)
    expect(counter('Submissions')).toBe(3)
  })

  it('keeps the disabled look without hover or active feedback while loading', async () => {
    await Loading.run({ globals: { theme: 'dark', density: 'compact' } })
    const canvas = within(document.body)
    const exporting = canvas.getByRole('button', { name: 'Exporting' })
    const unavailable = canvas.getByRole('button', { name: 'Unavailable' })

    expect(getComputedStyle(exporting).backgroundColor).toBe(
      getComputedStyle(unavailable).backgroundColor,
    )
    expect(getComputedStyle(exporting).opacity).toBe(getComputedStyle(unavailable).opacity)
    expect(getComputedStyle(exporting).cursor).toBe(getComputedStyle(unavailable).cursor)

    // Freeze transitions so an immediate read cannot catch a repainting frame.
    exporting.style.transition = 'none'
    const idle = getComputedStyle(exporting).backgroundColor
    await userEvent.hover(exporting)
    expect(exporting.matches(':hover')).toBe(true)
    expect(getComputedStyle(exporting).backgroundColor).toBe(idle)

    // A held press still matches :active, but the styling ignores it.
    await userEvent.pointer({ target: exporting, keys: '[MouseLeft>]' })
    await expect.poll(() => exporting.matches(':active')).toBe(true)
    expect(getComputedStyle(exporting).backgroundColor).toBe(idle)
    await userEvent.pointer({ keys: '[/MouseLeft]' })
  })

  for (const theme of ['dark', 'light'] as const) {
    it(`passes axe in ${theme}`, async () => {
      await Loading.run({ globals: { theme, density: 'compact' } })
      expect((await axe.run(document.body)).violations).toEqual([])
    })
  }
})

describe('Button Reactive story', () => {
  it('updates the root attributes and class when props change', async () => {
    await Reactive.run({ globals: { theme: 'dark', density: 'compact' } })
    const canvas = within(document.body)
    const target = canvas.getByRole('button', { name: 'Target' })

    expect(target.dataset.intent).toBe('none')
    expect(target.dataset.variant).toBe('solid')
    expect(target.dataset.size).toBe('md')
    expect(target.className).toContain('stage-one')

    // Native attributes and the ref callback land on the root element.
    expect(target.title).toBe('Ref saw the button')
    expect(target).toHaveAttribute('name', 'reactive-target')
    expect(target).toHaveAttribute('type', 'submit')
    expect(target).toHaveAttribute('data-trace', 'retained')
    expect(getComputedStyle(target).letterSpacing).toBe('1px')

    // The visual props never reach the DOM as attributes.
    expect(target).not.toHaveAttribute('intent')
    expect(target).not.toHaveAttribute('variant')
    expect(target).not.toHaveAttribute('size')

    await userEvent.click(canvas.getByRole('button', { name: 'Change target' }))
    flush()
    expect(target.dataset.intent).toBe('danger')
    expect(target.dataset.variant).toBe('outline')
    expect(target.dataset.size).toBe('lg')
    expect(target.className).toContain('stage-two')
    expect(target.className).not.toContain('stage-one')
    expect(getComputedStyle(target).height).toBe('30px')
  })

  for (const theme of ['dark', 'light'] as const) {
    it(`passes axe in ${theme}`, async () => {
      await Reactive.run({ globals: { theme, density: 'compact' } })
      expect((await axe.run(document.body)).violations).toEqual([])
    })
  }
})
