import { within } from '@solidjs/testing-library'
import axe from 'axe-core'
import { flush } from 'solid-js'
import { composeStories } from 'storybook-solidjs-vite'
import { afterEach, describe, expect, it } from 'vitest'
import { server, userEvent } from 'vitest/browser'
import * as stories from './switch.stories'

const { Uncontrolled, Controlled, Composed } = composeStories(stories)

const matrices = [
  { theme: 'dark', density: 'compact', rowHeight: '24px' },
  { theme: 'dark', density: 'comfortable', rowHeight: '30px' },
  { theme: 'light', density: 'compact', rowHeight: '24px' },
  { theme: 'light', density: 'comfortable', rowHeight: '30px' },
] as const

afterEach(() => {
  document.body.innerHTML = ''
})

/** Resolve a semantic token to a rendered color for comparison with computed styles. */
function painted(token: string): string {
  const preview = document.querySelector('.oriole-preview') as HTMLElement
  const probe = document.createElement('div')
  probe.style.backgroundColor = token
  preview.append(probe)
  const color = getComputedStyle(probe).backgroundColor
  probe.remove()
  return color
}

function switchRoot(named: Element): HTMLElement {
  const root = named.closest('[data-scope="switch"][data-part="root"]')
  if (!root) throw new Error('expected a switch root')
  return root as HTMLElement
}

function part(root: Element, name: string): HTMLElement {
  const part = root.querySelector(`[data-scope="switch"][data-part="${name}"]`)
  if (!part) throw new Error(`expected switch part ${name}`)
  return part as HTMLElement
}

describe('Switch Uncontrolled story', () => {
  for (const { theme, density, rowHeight } of matrices) {
    it(`renders the design rows and passes axe in ${theme}/${density}`, async () => {
      await Uncontrolled.run({ globals: { theme, density } })
      const canvas = within(document.body)

      const snap = canvas.getByRole('switch', { name: 'Snap to grid' })
      const labels = canvas.getByRole('switch', { name: 'Show labels' })
      const invalid = canvas.getByRole('switch', { name: 'Invalid' })
      const off = canvas.getByRole('switch', { name: 'Live updates, off and disabled' })
      const on = canvas.getByRole('switch', { name: 'Auto save, on and disabled' })

      const snapRoot = switchRoot(snap)
      const labelsRoot = switchRoot(labels)
      const invalidRoot = switchRoot(invalid)
      const offRoot = switchRoot(off)
      const onRoot = switchRoot(on)

      expect(snapRoot.dataset.state).toBe('checked')
      expect(labelsRoot.dataset.state).toBe('unchecked')
      expect(invalidRoot.dataset.state).toBe('unchecked')
      expect(offRoot.dataset.state).toBe('unchecked')
      expect(onRoot.dataset.state).toBe('checked')

      expect(snapRoot.tagName).toBe('LABEL')
      // The track is 28×16 in both densities; the thumb is 10px.
      const control = part(snapRoot, 'control')
      const controlStyle = getComputedStyle(control)
      expect(controlStyle.width).toBe('28px')
      expect(controlStyle.height).toBe('16px')
      const thumb = part(snapRoot, 'thumb')
      expect(getComputedStyle(thumb).width).toBe('10px')
      expect(getComputedStyle(thumb).height).toBe('10px')

      // The whole row is the target: control-height min-height, 8px gap.
      expect(getComputedStyle(snapRoot).minHeight).toBe(rowHeight)
      expect(getComputedStyle(snapRoot).gap).toBe('8px')

      // On: primary solid fill and edge, on-solid thumb. Off: input fill with
      // a strong border, muted thumb.
      expect(controlStyle.backgroundColor).toBe(painted('var(--ptp-color-primary-solid)'))
      expect(controlStyle.borderColor).toBe(painted('var(--ptp-color-primary-solid)'))
      expect(getComputedStyle(thumb).backgroundColor).toBe(
        painted('var(--ptp-color-primary-on-solid)'),
      )
      const labelsControl = part(labelsRoot, 'control')
      expect(getComputedStyle(labelsControl).backgroundColor).toBe(
        painted('var(--ptp-color-input)'),
      )
      expect(getComputedStyle(labelsControl).borderColor).toBe(
        painted('var(--ptp-color-border-strong)'),
      )
      expect(getComputedStyle(part(labelsRoot, 'thumb')).backgroundColor).toBe(
        painted('var(--ptp-color-text-muted)'),
      )

      // Invalid paints the track edge danger; required reaches the input.
      expect(invalidRoot).toHaveAttribute('data-invalid')
      expect(invalid).toHaveAttribute('aria-invalid', 'true')
      expect(invalid).toHaveAttribute('required')
      expect(getComputedStyle(part(invalidRoot, 'control')).borderColor).toBe(
        painted('var(--ptp-color-danger-solid)'),
      )

      for (const [root, input] of [
        [offRoot, off],
        [onRoot, on],
      ] as const) {
        expect(root).toHaveAttribute('data-disabled')
        expect(input).toHaveProperty('disabled', true)
        expect(getComputedStyle(root).opacity).toBe('0.5')
      }

      expect((await axe.run(document.body)).violations).toEqual([])
    })

    it(`paints a checked invalid track danger in ${theme}/${density}`, async () => {
      await Uncontrolled.run({ globals: { theme, density } })
      const canvas = within(document.body)

      const invalid = canvas.getByRole('switch', { name: 'Invalid' })
      const invalidRoot = switchRoot(invalid)
      const invalidControl = part(invalidRoot, 'control')

      // Unchecked invalid keeps the input fill; only the edge is danger.
      expect(getComputedStyle(invalidControl).backgroundColor).toBe(
        painted('var(--ptp-color-input)'),
      )

      await userEvent.click(canvas.getByText('Invalid', { exact: true }))
      await expect
        .poll(() => getComputedStyle(invalidControl).backgroundColor)
        .toBe(painted('var(--ptp-color-danger-solid)'))
      expect(getComputedStyle(part(invalidRoot, 'thumb')).backgroundColor).toBe(
        painted('var(--ptp-color-danger-on-solid)'),
      )
      expect(invalid).toHaveAttribute('aria-invalid', 'true')
    })
  }

  it('toggles by clicking the visible label and reports value-first details', async () => {
    await Uncontrolled.run({ globals: { theme: 'dark', density: 'compact' } })
    const canvas = within(document.body)

    // The whole row is the target: clicking the label text activates the switch.
    await userEvent.click(canvas.getByText('Show labels'))
    const labels = canvas.getByRole('switch', { name: 'Show labels' })
    await expect.poll(() => switchRoot(labels).dataset.state).toBe('checked')

    await userEvent.click(canvas.getByText('Snap to grid'))
    const snap = canvas.getByRole('switch', { name: 'Snap to grid' })
    await expect.poll(() => switchRoot(snap).dataset.state).toBe('unchecked')
    expect(Uncontrolled.args.onCheckedChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ checked: false }),
    )
  })

  it('leaves disabled switches unchanged', async () => {
    await Uncontrolled.run({ globals: { theme: 'dark', density: 'compact' } })
    const canvas = within(document.body)

    // Force skips Playwright's disabled actionability check so the guarded
    // labels are exercised rather than bypassed.
    await userEvent.click(canvas.getByText('Live updates, off and disabled'), { force: true })
    flush()
    const off = canvas.getByRole('switch', { name: 'Live updates, off and disabled' })
    expect(switchRoot(off).dataset.state).toBe('unchecked')

    await userEvent.click(canvas.getByText('Auto save, on and disabled'), { force: true })
    flush()
    const on = canvas.getByRole('switch', { name: 'Auto save, on and disabled' })
    expect(switchRoot(on).dataset.state).toBe('checked')

    expect(Uncontrolled.args.onCheckedChange).not.toHaveBeenCalled()
  })

  it('moves focus by keyboard with a visible track outline and toggles on Space', async () => {
    await Uncontrolled.run({ globals: { theme: 'dark', density: 'compact' } })
    const canvas = within(document.body)
    const snap = canvas.getByRole('switch', { name: 'Snap to grid' })
    const control = part(switchRoot(snap), 'control')

    if (server.browser === 'webkit') {
      // Playwright's WebKit cannot move focus with the Tab key (full keyboard
      // access has no automation API), so place focus directly; Space still
      // sends a real key.
      ;(snap as HTMLElement).focus()
      expect(document.activeElement).toBe(snap)
    } else {
      await userEvent.tab()
      expect(document.activeElement).toBe(snap)
      // Focus goes on the track through data-focus-visible.
      await expect.poll(() => control.hasAttribute('data-focus-visible')).toBe(true)
      expect(getComputedStyle(control).outlineStyle).toBe('solid')
      expect(getComputedStyle(control).outlineWidth).toBe('2px')
    }

    await userEvent.keyboard('{Space}')
    await expect.poll(() => switchRoot(snap).dataset.state).toBe('unchecked')
    expect(Uncontrolled.args.onCheckedChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ checked: false }),
    )
  })
})

describe('Switch Controlled story', () => {
  it('follows the checked prop without firing the callback for outside changes', async () => {
    await Controlled.run({ globals: { theme: 'dark', density: 'compact' } })
    const canvas = within(document.body)
    const live = canvas.getByRole('switch', { name: 'Live updates' })
    const root = switchRoot(live)

    // The prop layer forwards native label attributes (class, style, ref
    // callbacks) to the rendered root.
    expect(root).toHaveClass('live-updates')
    expect(root).toHaveAttribute('data-ref-target', 'switch')
    expect(root.style.letterSpacing).toBe('1px')

    expect(root.dataset.state).toBe('unchecked')
    expect(live).toHaveProperty('checked', false)
    await userEvent.click(canvas.getByText('Live updates'))
    await expect.poll(() => (live as HTMLInputElement).checked).toBe(true)
    expect(Controlled.args.onCheckedChange).toHaveBeenCalledWith(
      true,
      expect.objectContaining({ checked: true }),
    )

    // Setting the prop from outside does not count as a change request.
    await userEvent.click(canvas.getByRole('button', { name: 'Turn off' }))
    await expect.poll(() => root.dataset.state).toBe('unchecked')
    expect(live).toHaveProperty('checked', false)
    expect(Controlled.args.onCheckedChange).toHaveBeenCalledTimes(1)
  })

  for (const theme of ['dark', 'light'] as const) {
    it(`passes axe in ${theme}`, async () => {
      await Controlled.run({ globals: { theme, density: 'compact' } })
      expect((await axe.run(document.body)).violations).toEqual([])
    })
  }
})

describe('Switch Composed story', () => {
  it('renders the styled parts and reports Ark details on the parts layer', async () => {
    await Composed.run({ globals: { theme: 'dark', density: 'compact' } })
    const canvas = within(document.body)

    const snap = canvas.getByRole('switch', { name: 'Snap to grid' })
    const root = switchRoot(snap)
    expect(root.tagName).toBe('LABEL')
    for (const name of ['control', 'thumb', 'label', 'hidden-input']) {
      part(root, name)
    }
    // The switch role sits on the hidden-input part.
    expect(snap).toHaveAttribute('data-part', 'hidden-input')
    expect(snap).toHaveAttribute('type', 'checkbox')

    // Context exposes the machine state to descendants.
    expect(canvas.getByText('Off')).toBeDefined()

    await userEvent.click(canvas.getByText('Snap to grid'))
    await expect.poll(() => root.dataset.state).toBe('checked')
    expect(canvas.getByText('On')).toBeDefined()
    // The parts layer keeps Ark's signature: details is the only argument.
    expect(Composed.args.onCheckedChange).toHaveBeenCalledWith(
      expect.objectContaining({ checked: true }),
    )
    expect(Composed.args.onCheckedChange).toHaveBeenCalledTimes(1)

    // RootProvider drives a switch from an external useSwitch.
    const provided = canvas.getByRole('switch', { name: 'Provided switch' })
    expect(switchRoot(provided).dataset.state).toBe('checked')
    await userEvent.click(canvas.getByText('Provided switch'))
    await expect.poll(() => switchRoot(provided).dataset.state).toBe('unchecked')
  })

  for (const theme of ['dark', 'light'] as const) {
    it(`passes axe in ${theme}`, async () => {
      await Composed.run({ globals: { theme, density: 'compact' } })
      expect((await axe.run(document.body)).violations).toEqual([])
    })
  }
})
