import { within } from '@solidjs/testing-library'
import axe from 'axe-core'
import { flush } from 'solid-js'
import { composeStories } from 'storybook-solidjs-vite'
import { afterEach, describe, expect, it } from 'vitest'
import { cdp, server, userEvent } from 'vitest/browser'
import * as stories from './switch.stories'

const { Uncontrolled, Controlled, Composed, Scrolling, AccessibleNames, Wide } =
  composeStories(stories)

const matrices = [
  { theme: 'dark', density: 'compact', rowHeight: '24px' },
  { theme: 'dark', density: 'comfortable', rowHeight: '30px' },
  { theme: 'light', density: 'compact', rowHeight: '24px' },
  { theme: 'light', density: 'comfortable', rowHeight: '30px' },
] as const

afterEach(() => {
  document.body.innerHTML = ''
})

/** Resolve a token or system color to a rendered color for comparison with computed styles. */
function painted(token: string): string {
  const preview = document.querySelector('.oriole-preview') as HTMLElement
  const probe = document.createElement('div')
  // Opt out so system color keywords stay system colors under forced colors.
  probe.style.forcedColorAdjust = 'none'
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
  it('does not emit unsupported visual attributes on the root', async () => {
    await Uncontrolled.run({ globals: { theme: 'dark', density: 'compact' } })
    const snap = within(document.body).getByRole('switch', { name: 'Snap to grid' })
    const root = switchRoot(snap)
    expect(root).not.toHaveAttribute('data-size')
    expect(root).not.toHaveAttribute('data-intent')
    expect(root).not.toHaveAttribute('data-variant')
  })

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

describe('Switch forced colors', () => {
  // CDP media emulation exists only in Chromium.
  it.skipIf(server.browser !== 'chromium')(
    'keeps on, off, and disabled distinguishable in forced colors',
    async () => {
      const session = cdp()
      try {
        await session.send('Emulation.setEmulatedMedia', {
          features: [{ name: 'forced-colors', value: 'active' }],
        })
        await Uncontrolled.run({ globals: { theme: 'dark', density: 'compact' } })
        const canvas = within(document.body)
        expect(matchMedia('(forced-colors: active)').matches).toBe(true)

        const snap = canvas.getByRole('switch', { name: 'Snap to grid' })
        const labels = canvas.getByRole('switch', { name: 'Show labels' })
        const off = canvas.getByRole('switch', { name: 'Live updates, off and disabled' })
        const on = canvas.getByRole('switch', { name: 'Auto save, on and disabled' })
        const snapRoot = switchRoot(snap)
        const labelsRoot = switchRoot(labels)
        const offRoot = switchRoot(off)
        const onRoot = switchRoot(on)

        // Off: ButtonFace fill, ButtonText edge and thumb.
        const offControl = part(labelsRoot, 'control')
        expect(getComputedStyle(offControl).backgroundColor).toBe(painted('ButtonFace'))
        expect(getComputedStyle(offControl).borderColor).toBe(painted('ButtonText'))
        expect(getComputedStyle(part(labelsRoot, 'thumb')).backgroundColor).toBe(
          painted('ButtonText'),
        )

        // On: Highlight fill and edge, HighlightText thumb.
        const onControl = part(snapRoot, 'control')
        expect(getComputedStyle(onControl).backgroundColor).toBe(painted('Highlight'))
        expect(getComputedStyle(onControl).borderColor).toBe(painted('Highlight'))
        expect(getComputedStyle(part(snapRoot, 'thumb')).backgroundColor).toBe(
          painted('HighlightText'),
        )
        expect(getComputedStyle(offControl).backgroundColor).not.toBe(
          getComputedStyle(onControl).backgroundColor,
        )

        // Disabled: GrayText ink on ButtonFace, at full opacity so the OS
        // colors do the dimming.
        for (const [root, input] of [
          [offRoot, off],
          [onRoot, on],
        ] as const) {
          const control = part(root, 'control')
          expect(getComputedStyle(control).backgroundColor).toBe(painted('ButtonFace'))
          expect(getComputedStyle(control).borderColor).toBe(painted('GrayText'))
          expect(getComputedStyle(part(root, 'thumb')).backgroundColor).toBe(painted('GrayText'))
          expect(getComputedStyle(root).opacity).toBe('1')
          expect(input).toHaveProperty('disabled', true)
        }

        // Every thumb still reads against its own track.
        for (const root of [labelsRoot, snapRoot, offRoot, onRoot]) {
          expect(getComputedStyle(part(root, 'thumb')).backgroundColor).not.toBe(
            getComputedStyle(part(root, 'control')).backgroundColor,
          )
        }

        // Disabled thumbs still sit on opposite sides of the track.
        const insets = [offRoot, onRoot].map(
          (root) =>
            part(root, 'thumb').getBoundingClientRect().left -
            part(root, 'control').getBoundingClientRect().left,
        )
        expect(insets[1]).toBeGreaterThan((insets[0] ?? 0) + 5)

        // Keyboard focus keeps a visible Highlight outline in forced colors.
        await userEvent.tab()
        expect(document.activeElement).toBe(snap)
        await expect.poll(() => getComputedStyle(onControl).outlineStyle).toBe('solid')
        expect(getComputedStyle(onControl).outlineColor).toBe(painted('Highlight'))

        // Checking invalid under forced colors uses Highlight, not danger.
        const invalid = canvas.getByRole('switch', { name: 'Invalid' })
        const invalidRoot = switchRoot(invalid)
        const invalidControl = part(invalidRoot, 'control')
        await userEvent.click(canvas.getByText('Invalid', { exact: true }))
        await expect
          .poll(() => getComputedStyle(invalidControl).backgroundColor)
          .toBe(painted('Highlight'))
        expect(getComputedStyle(part(invalidRoot, 'thumb')).backgroundColor).toBe(
          painted('HighlightText'),
        )
      } finally {
        await session.send('Emulation.setEmulatedMedia', { features: [] })
      }
    },
  )
})

describe('Switch scrolling', () => {
  it('keeps hidden inputs inside a short scrolling box', async () => {
    await Scrolling.run({ globals: { theme: 'dark', density: 'compact' } })
    const canvas = within(document.body)

    const region = canvas.getByRole('region', { name: 'Preferences' })
    expect(region.scrollHeight).toBeGreaterThan(region.clientHeight)

    // The region, not the document, owns the overflow.
    const doc = document.documentElement
    expect(doc.scrollHeight).toBe(doc.clientHeight)

    const switches = canvas.getAllByRole('switch')
    const last = switches[switches.length - 1]
    expect(last).toBeInstanceOf(HTMLInputElement)
    if (!(last instanceof HTMLInputElement)) {
      throw new Error('expected the last switch to be an input')
    }
    // The input's containing block is the root, so it scrolls with the row.
    expect(last.offsetParent).toBe(switchRoot(last))
  })
})

describe('Switch accessible names', () => {
  it('puts accessible names and descriptions on the focusable input', async () => {
    await AccessibleNames.run({ globals: { theme: 'dark', density: 'compact' } })
    const canvas = within(document.body)
    const [quiet, external, override] = canvas.getAllByRole('switch')
    if (!quiet || !external || !override) {
      throw new Error('expected three switches')
    }

    // Naming attributes land on the input, not the label root.
    await expect.element(quiet).toHaveAccessibleName('Quiet hours')
    await expect.element(quiet).toHaveAccessibleDescription('Syncs changes in the background.')
    expect(quiet).toHaveAttribute('aria-label', 'Quiet hours')
    expect(quiet).toHaveAttribute('aria-describedby', 'switch-help')
    const quietRoot = switchRoot(quiet)
    expect(quietRoot).not.toHaveAttribute('aria-label')
    expect(quietRoot).not.toHaveAttribute('aria-describedby')
    // An aria-labeled switch renders no empty visible label part.
    expect(quietRoot.querySelector('[data-scope="switch"][data-part="label"]')).toBeNull()

    await expect.element(external).toHaveAccessibleName('Background sync')
    await expect.element(external).toHaveAccessibleDescription('Syncs changes in the background.')
    expect(external).toHaveAttribute('aria-labelledby', 'external-switch-label')
    const externalRoot = switchRoot(external)
    expect(externalRoot).not.toHaveAttribute('aria-labelledby')
    // The visible label part still renders alongside explicit naming.
    expect(externalRoot.querySelector('[data-scope="switch"][data-part="label"]')).not.toBeNull()

    // An explicit aria-label wins over the visible label text: Ark's
    // generated aria-labelledby must be suppressed, not left dangling.
    await expect.element(override).toHaveAccessibleName('Alert sounds')
    expect(override).not.toHaveAttribute('aria-labelledby')

    // The computed names resolve through role queries too.
    expect(canvas.getByRole('switch', { name: 'Quiet hours' })).toBe(quiet)
    expect(canvas.getByRole('switch', { name: 'Background sync' })).toBe(external)
    expect(canvas.getByRole('switch', { name: 'Alert sounds' })).toBe(override)
  })
})

describe('Switch wide track', () => {
  for (const dir of ['ltr', 'rtl'] as const) {
    for (const [name, width] of [
      ['Default', 28],
      ['Fixed', 48],
      ['Percentage', 100],
    ] as const) {
      it(`moves the thumb at ${name} width in ${dir}`, async () => {
        await Wide.run({ globals: { theme: 'dark', density: 'compact' } })
        const canvas = within(document.body)

        const wide = canvas.getByRole('switch', { name: `${name} ${dir}` })
        const root = switchRoot(wide)
        const track = part(root, 'control')
        const thumb = part(root, 'thumb')

        expect(getComputedStyle(track).direction).toBe(dir)
        expect(track.getBoundingClientRect().width).toBeCloseTo(width, 0)

        // Inline start/end as physical insets: start is right in RTL.
        const inset = (side: 'start' | 'end') => {
          const thumbRect = thumb.getBoundingClientRect()
          const trackRect = track.getBoundingClientRect()
          const start =
            dir === 'ltr' ? thumbRect.left - trackRect.left : trackRect.right - thumbRect.right
          const end =
            dir === 'ltr' ? trackRect.right - thumbRect.right : thumbRect.left - trackRect.left
          return side === 'start' ? start : end
        }

        // The unchecked thumb sits 3px (border + padding) off the start edge.
        const startInset = inset('start')
        expect(startInset).toBeCloseTo(3, 0)
        await userEvent.click(canvas.getByText(`${name} ${dir}`))
        await expect.poll(() => inset('end')).toBeCloseTo(startInset, 0)
        expect(root.dataset.state).toBe('checked')
      })
    }
  }
})

describe('Switch regression stories accessibility', () => {
  for (const [name, story] of [
    ['Scrolling', Scrolling],
    ['Accessible names', AccessibleNames],
    ['Wide', Wide],
  ] as const) {
    for (const theme of ['dark', 'light'] as const) {
      it(`${name} passes axe in ${theme}`, async () => {
        await story.run({ globals: { theme, density: 'compact' } })
        expect((await axe.run(document.body)).violations).toEqual([])
      })
    }
  }
})
