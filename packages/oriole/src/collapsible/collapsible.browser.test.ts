import { within } from '@solidjs/testing-library'
import axe from 'axe-core'
import { flush } from 'solid-js'
import { composeStories } from 'storybook-solidjs-vite'
import { afterEach, describe, expect, it } from 'vitest'
import { cdp, server, userEvent } from 'vitest/browser'
import * as stories from './collapsible.stories'

const { Design, Controlled, Composed, ContentMounting, Direction, IconOverride } =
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

/** Resolve a transform shorthand to the computed matrix for comparison. */
function transformed(transform: string): string {
  const preview = document.querySelector('.oriole-preview') as HTMLElement
  const probe = document.createElement('div')
  probe.style.transform = transform
  preview.append(probe)
  const value = getComputedStyle(probe).transform
  probe.remove()
  return value
}

function collapsibleRoot(named: Element): HTMLElement {
  const root = named.closest('[data-scope="collapsible"][data-part="root"]')
  if (!root) throw new Error('expected a collapsible root')
  return root as HTMLElement
}

function part(root: Element, name: string): HTMLElement {
  if (name === 'root') {
    expect(root).toHaveAttribute('data-part', 'root')
    return root as HTMLElement
  }
  const part = root.querySelector(`[data-scope="collapsible"][data-part="${name}"]`)
  if (!part) throw new Error(`expected collapsible part ${name}`)
  return part as HTMLElement
}

/** The trigger's `aria-controls` must resolve to the rendered content part. */
function controlledContent(trigger: HTMLElement): HTMLElement {
  const id = trigger.getAttribute('aria-controls')
  expect(id).toBeTruthy()
  const content = document.getElementById(id as string)
  expect(content).not.toBeNull()
  expect(content).toHaveAttribute('data-scope', 'collapsible')
  expect(content).toHaveAttribute('data-part', 'content')
  return content as HTMLElement
}

describe('Collapsible Design story', () => {
  it('does not emit unsupported visual attributes on the root', async () => {
    await Design.run({ globals: { theme: 'dark', density: 'compact' } })
    const actions = within(document.body).getByRole('button', { name: 'Actions' })
    const root = collapsibleRoot(actions)
    expect(root).not.toHaveAttribute('data-size')
    expect(root).not.toHaveAttribute('data-intent')
    expect(root).not.toHaveAttribute('data-variant')
  })

  for (const { theme, density, rowHeight } of matrices) {
    it(`renders the design rows and passes axe in ${theme}/${density}`, async () => {
      await Design.run({ globals: { theme, density } })
      const canvas = within(document.body)

      const actions = canvas.getByRole('button', { name: 'Actions' })
      const forms = canvas.getByRole('button', { name: 'Forms' })
      const disabled = canvas.getByRole('button', { name: 'Disabled' })
      const actionsRoot = collapsibleRoot(actions)
      const formsRoot = collapsibleRoot(forms)
      const disabledRoot = collapsibleRoot(disabled)

      // Public part names on every rendered part.
      for (const root of [actionsRoot, formsRoot, disabledRoot]) {
        for (const name of ['root', 'trigger', 'indicator', 'content']) {
          expect(part(root, name).dataset.part).toBe(name)
          expect(part(root, name).dataset.scope).toBe('collapsible')
        }
      }

      expect(actionsRoot.dataset.state).toBe('open')
      expect(formsRoot.dataset.state).toBe('closed')
      expect(disabledRoot.dataset.state).toBe('closed')

      // aria-expanded on the trigger; aria-controls resolves to the content.
      expect(actions).toHaveAttribute('aria-expanded', 'true')
      expect(forms).toHaveAttribute('aria-expanded', 'false')
      const actionsContent = controlledContent(actions)
      expect(actionsContent).not.toHaveAttribute('hidden')
      const formsContent = controlledContent(forms)
      expect(formsContent).toHaveAttribute('hidden')

      // The trigger is a full-width row, one control height tall, 600 weight.
      const triggerStyle = getComputedStyle(actions)
      expect(triggerStyle.minHeight).toBe(rowHeight)
      expect(triggerStyle.fontWeight).toBe('600')
      expect(actions.getBoundingClientRect().height).toBeCloseTo(Number.parseFloat(rowHeight), 0)
      expect(actionsRoot.getBoundingClientRect().width).toBe(actions.getBoundingClientRect().width)

      // The content lines up with the trigger's text: a 32px indent and the
      // indicator's built-in chevron at icon size.
      expect(getComputedStyle(actionsContent).paddingInlineStart).toBe('32px')
      const indicator = part(actionsRoot, 'indicator')
      const icon = indicator.querySelector('[data-scope="icon"]')
      expect(icon).not.toBeNull()
      expect(getComputedStyle(icon as HTMLElement).width).toBe('16px')
      expect(getComputedStyle(icon as HTMLElement).height).toBe('16px')

      // The chevron turns a quarter when open, sits straight when closed.
      expect(getComputedStyle(indicator).transform).toBe(transformed('rotate(90deg)'))
      expect(getComputedStyle(part(formsRoot, 'indicator')).transform).toBe('none')

      // The chevron stays out of the computed name; the expanded state is announced.
      await expect.element(actions).toHaveAccessibleName('Actions')

      // Disabled: half opacity, not-allowed cursor, real disabled button.
      expect(disabledRoot).toHaveAttribute('data-disabled')
      // The generated reference lists data-state and data-disabled for every
      // part — the Disabled row shows both together on all four. (The open
      // content's data-state is transient by Zag's design and not claimed.)
      for (const name of ['root', 'trigger', 'indicator', 'content']) {
        const el = part(disabledRoot, name)
        expect(el, name).toHaveAttribute('data-state', 'closed')
        expect(el, name).toHaveAttribute('data-disabled')
      }
      expect(disabled).toHaveProperty('disabled', true)
      expect(getComputedStyle(disabled).opacity).toBe('0.5')
      expect(getComputedStyle(disabled).cursor).toBe('not-allowed')

      expect((await axe.run(document.body)).violations).toEqual([])
    })
  }

  it('toggles open and closed, moving the link in and out of the tree', async () => {
    await Design.run({ globals: { theme: 'dark', density: 'compact' } })
    const canvas = within(document.body)

    // A closed group's content is hidden: its link is neither rendered nor
    // reachable as a link.
    expect(canvas.queryByRole('link', { name: 'Switch' })).toBeNull()

    const forms = canvas.getByRole('button', { name: 'Forms' })
    const formsRoot = collapsibleRoot(forms)
    await userEvent.click(forms)
    await expect.poll(() => formsRoot.dataset.state).toBe('open')
    expect(forms).toHaveAttribute('aria-expanded', 'true')

    const link = canvas.getByRole('link', { name: 'Switch' })
    expect(controlledContent(forms)).not.toHaveAttribute('hidden')
    expect(link.getBoundingClientRect().height).toBeGreaterThan(0)

    // Closing hides it again.
    await userEvent.click(forms)
    await expect.poll(() => formsRoot.dataset.state).toBe('closed')
    await expect.poll(() => controlledContent(forms).hasAttribute('hidden')).toBe(true)
    expect(forms).toHaveAttribute('aria-expanded', 'false')
    expect(canvas.queryByRole('link', { name: 'Switch' })).toBeNull()

    // Value-first callback: next open value, then Ark's details.
    expect(Design.args.onOpenChange).toHaveBeenCalledWith(
      true,
      expect.objectContaining({ open: true }),
    )
    expect(Design.args.onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ open: false }),
    )
  })

  it('moves focus by keyboard with a visible inside outline and toggles on Enter and Space', async () => {
    await Design.run({ globals: { theme: 'dark', density: 'compact' } })
    const canvas = within(document.body)
    const actions = canvas.getByRole('button', { name: 'Actions' })
    const forms = canvas.getByRole('button', { name: 'Forms' })

    if (server.browser === 'webkit') {
      // Playwright's WebKit cannot move focus with the Tab key (full keyboard
      // access has no automation API), so place focus directly; Enter and
      // Space still send real keys.
      ;(forms as HTMLElement).focus()
      expect(document.activeElement).toBe(forms)
    } else {
      await userEvent.tab()
      expect(document.activeElement).toBe(actions)
      // The focus ring sits inside the row so stacked groups don't cover it.
      await expect.poll(() => getComputedStyle(actions).outlineStyle).toBe('solid')
      expect(getComputedStyle(actions).outlineWidth).toBe('2px')
      expect(getComputedStyle(actions).outlineOffset).toBe('-2px')
      // The open group's links are tab stops; the closed group's are not —
      // the next tabbable trigger is Forms.
      await userEvent.tab()
      expect(document.activeElement).toBe(canvas.getByRole('link', { name: 'Button' }))
      await userEvent.tab()
      expect(document.activeElement).toBe(canvas.getByRole('link', { name: 'Menu' }))
      await userEvent.tab()
      expect(document.activeElement).toBe(forms)
    }

    // A hidden link is never a tab stop: tabbing past the groups keeps
    // focus on triggers.
    const formsRoot = collapsibleRoot(forms)
    expect(formsRoot.dataset.state).toBe('closed')
    await userEvent.keyboard('{Enter}')
    await expect.poll(() => formsRoot.dataset.state).toBe('open')
    await userEvent.keyboard('{Space}')
    await expect.poll(() => formsRoot.dataset.state).toBe('closed')
  })

  it('leaves a disabled group unchanged', async () => {
    await Design.run({ globals: { theme: 'dark', density: 'compact' } })
    const canvas = within(document.body)

    // Force skips Playwright's disabled actionability check so the guarded
    // trigger is exercised rather than bypassed.
    await userEvent.click(canvas.getByRole('button', { name: 'Disabled' }), { force: true })
    flush()
    const disabled = canvas.getByRole('button', { name: 'Disabled' })
    expect(collapsibleRoot(disabled).dataset.state).toBe('closed')
    expect(disabled).toHaveAttribute('aria-expanded', 'false')
    expect(canvas.queryByRole('link', { name: 'Locked link' })).toBeNull()
    expect(Design.args.onOpenChange).not.toHaveBeenCalled()
  })
})

describe('Collapsible Controlled story', () => {
  it('starts closed when open={false} even with defaultOpen, then follows the signal', async () => {
    await Controlled.run({ globals: { theme: 'dark', density: 'compact' } })
    const canvas = within(document.body)
    const live = canvas.getByRole('button', { name: 'Live updates' })
    const root = collapsibleRoot(live)

    // Controlled false beats defaultOpen: closed, collapsed and hidden.
    expect(root.dataset.state).toBe('closed')
    expect(live).toHaveAttribute('aria-expanded', 'false')
    expect(controlledContent(live)).toHaveAttribute('hidden')

    await userEvent.click(live)
    await expect.poll(() => root.dataset.state).toBe('open')
    expect(live).toHaveAttribute('aria-expanded', 'true')
    expect(Controlled.args.onOpenChange).toHaveBeenCalledWith(
      true,
      expect.objectContaining({ open: true }),
    )
    expect(canvas.getByRole('link', { name: 'Live link' })).toBeDefined()

    // Setting the signal from outside does not count as a change request.
    await userEvent.click(live)
    await expect.poll(() => root.dataset.state).toBe('closed')
    await userEvent.click(canvas.getByRole('button', { name: 'Open the group' }))
    await expect.poll(() => root.dataset.state).toBe('open')
    expect(live).toHaveAttribute('aria-expanded', 'true')
    expect(Controlled.args.onOpenChange).toHaveBeenCalledTimes(2)
  })

  for (const theme of ['dark', 'light'] as const) {
    it(`passes axe in ${theme}`, async () => {
      await Controlled.run({ globals: { theme, density: 'compact' } })
      expect((await axe.run(document.body)).violations).toEqual([])
    })
  }
})

describe('Collapsible Composed story', () => {
  it('renders the styled parts and reports Ark details on the parts layer', async () => {
    await Composed.run({ globals: { theme: 'dark', density: 'compact' } })
    const canvas = within(document.body)

    const trigger = canvas.getByRole('button', { name: 'Composed group' })
    const root = collapsibleRoot(trigger)
    for (const name of ['root', 'trigger', 'indicator', 'content']) {
      part(root, name)
    }

    // The custom indicator marker renders, while the computed name stays the
    // trigger's text.
    const marker = part(root, 'indicator').querySelector('[data-chevron="custom"]')
    expect(marker).not.toBeNull()
    await expect.element(trigger).toHaveAccessibleName('Composed group')

    // Context exposes the machine state to descendants.
    expect(canvas.getByText('Collapsed')).toBeDefined()

    await userEvent.click(trigger)
    await expect.poll(() => root.dataset.state).toBe('open')
    expect(canvas.getByText('Expanded')).toBeDefined()
    expect(canvas.getByRole('link', { name: 'Composed link' })).toBeDefined()
    // The parts layer keeps Ark's signature: details is the only argument.
    expect(Composed.args.onOpenChange).toHaveBeenCalledWith(expect.objectContaining({ open: true }))
    expect(Composed.args.onOpenChange).toHaveBeenCalledTimes(1)

    // RootProvider drives a group from an external useCollapsible.
    const provided = canvas.getByRole('button', { name: 'Provided group' })
    expect(collapsibleRoot(provided).dataset.state).toBe('open')
    expect(canvas.getByRole('link', { name: 'Provided link' })).toBeDefined()
    await userEvent.click(provided)
    await expect.poll(() => collapsibleRoot(provided).dataset.state).toBe('closed')
  })

  for (const theme of ['dark', 'light'] as const) {
    it(`passes axe in ${theme}`, async () => {
      await Composed.run({ globals: { theme, density: 'compact' } })
      expect((await axe.run(document.body)).violations).toEqual([])
    })
  }
})

describe('Collapsible ContentMounting story', () => {
  it('mounts content on first open and removes it on close', async () => {
    await ContentMounting.run({ globals: { theme: 'dark', density: 'compact' } })
    const canvas = within(document.body)
    const trigger = canvas.getByRole('button', { name: 'On demand' })
    const root = collapsibleRoot(trigger)
    expect(root.querySelector('[data-part="content"]')).toBeNull()

    await userEvent.click(trigger)
    await expect.poll(() => canvas.queryByRole('link', { name: 'On demand link' })).not.toBeNull()
    // The caller's style joins Ark's measurement instead of replacing it.
    const content = part(root, 'content')
    expect(content.style.scrollMarginTop).toBe('4px')
    expect(content.style.getPropertyValue('--height')).not.toBe('')

    await userEvent.click(trigger)
    await expect.poll(() => root.querySelector('[data-part="content"]')).toBeNull()
  })

  it('draws content through render with the part props and live state', async () => {
    await ContentMounting.run({ globals: { theme: 'dark', density: 'compact' } })
    const canvas = within(document.body)
    const trigger = canvas.getByRole('button', { name: 'Custom element' })
    const content = part(collapsibleRoot(trigger), 'content')
    expect(content.tagName).toBe('SECTION')
    expect(content.id).toBe(trigger.getAttribute('aria-controls'))
    expect(content).toHaveAttribute('data-visible', 'true')

    await userEvent.click(trigger)
    await expect.poll(() => content.hasAttribute('hidden')).toBe(true)
    expect(content).toHaveAttribute('data-visible', 'false')
  })

  for (const theme of ['dark', 'light'] as const) {
    it(`passes axe in ${theme}`, async () => {
      await ContentMounting.run({ globals: { theme, density: 'compact' } })
      expect((await axe.run(document.body)).violations).toEqual([])
    })
  }
})

describe('Collapsible direction and growth', () => {
  it('points the closed chevron left and indents on the right in rtl', async () => {
    await Direction.run({ globals: { theme: 'dark', density: 'compact' } })
    const canvas = within(document.body)

    const closedLtr = canvas.getByRole('button', { name: 'Closed ltr' })
    const closedRtl = canvas.getByRole('button', { name: 'Closed rtl' })
    const propRtl = canvas.getByRole('button', { name: 'Prop direction' })

    // Closed: straight down to the right in ltr, mirrored to the left in rtl —
    // both through LocaleProvider and through the prop layer's own dir.
    expect(getComputedStyle(part(collapsibleRoot(closedLtr), 'indicator')).transform).toBe('none')
    for (const trigger of [closedRtl, propRtl]) {
      const indicator = part(collapsibleRoot(trigger), 'indicator')
      expect(indicator).toHaveAttribute('dir', 'rtl')
      expect(getComputedStyle(indicator).transform).toBe(transformed('rotate(180deg)'))
    }

    // The open chevron points down in both directions.
    const openLtr = canvas.getByRole('button', { name: 'Open ltr' })
    const openRtl = canvas.getByRole('button', { name: 'Open rtl' })
    for (const trigger of [openLtr, openRtl]) {
      expect(getComputedStyle(part(collapsibleRoot(trigger), 'indicator')).transform).toBe(
        transformed('rotate(90deg)'),
      )
    }

    // The indent is logical: left in ltr, right in rtl.
    const ltrContent = controlledContent(openLtr)
    const rtlContent = controlledContent(openRtl)
    expect(getComputedStyle(ltrContent).paddingLeft).toBe('32px')
    expect(getComputedStyle(ltrContent).paddingRight).toBe('0px')
    expect(getComputedStyle(rtlContent).paddingRight).toBe('32px')
    expect(getComputedStyle(rtlContent).paddingLeft).toBe('0px')
    const propContent = controlledContent(propRtl)
    expect(propContent).toHaveAttribute('dir', 'rtl')
    expect(getComputedStyle(propContent).paddingRight).toBe('32px')

    // Opening the rtl group turns the chevron to the same open orientation;
    // the transform transition settles within a frame or two.
    await userEvent.click(closedRtl)
    await expect.poll(() => collapsibleRoot(closedRtl).dataset.state).toBe('open')
    await expect
      .poll(() => getComputedStyle(part(collapsibleRoot(closedRtl), 'indicator')).transform)
      .toBe(transformed('rotate(90deg)'))
  })

  it('keeps growing content fully visible while open', async () => {
    await Direction.run({ globals: { theme: 'dark', density: 'compact' } })
    const canvas = within(document.body)

    const trigger = canvas.getByRole('button', { name: 'Growing' })
    const content = controlledContent(trigger)
    const before = content.getBoundingClientRect().height
    const lastBefore = canvas.getByRole('link', { name: 'Row 2' })
    expect(lastBefore.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      content.getBoundingClientRect().bottom + 1,
    )

    await userEvent.click(canvas.getByRole('button', { name: 'Add row' }))
    flush()
    await userEvent.click(canvas.getByRole('button', { name: 'Add row' }))
    flush()

    // The content takes its natural height: taller, unclipped, the last link
    // fully inside it.
    const grown = controlledContent(trigger)
    expect(grown.getBoundingClientRect().height).toBeGreaterThan(before)
    const lastRow = canvas.getByRole('link', { name: 'Row 4' })
    const contentRect = grown.getBoundingClientRect()
    const rowRect = lastRow.getBoundingClientRect()
    expect(rowRect.bottom).toBeLessThanOrEqual(contentRect.bottom + 1)
    expect(rowRect.height).toBeGreaterThan(0)
    expect(grown.scrollHeight).toBeLessThanOrEqual(grown.clientHeight + 1)
  })

  for (const theme of ['dark', 'light'] as const) {
    it(`passes axe in ${theme}`, async () => {
      await Direction.run({ globals: { theme, density: 'compact' } })
      expect((await axe.run(document.body)).violations).toEqual([])
    })
  }
})

describe('Collapsible icon override', () => {
  it('draws the provider icon while the trigger name stays its text', async () => {
    await IconOverride.run({ globals: { theme: 'dark', density: 'compact' } })
    const canvas = within(document.body)

    const trigger = canvas.getByRole('button', { name: 'Provider icon' })
    const indicator = part(collapsibleRoot(trigger), 'indicator')
    expect(indicator.querySelector('path[d="M7 4L17 12L7 20Z"]')).not.toBeNull()
    await expect.element(trigger).toHaveAccessibleName('Provider icon')
  })
})

describe('Collapsible reduced motion', () => {
  // CDP media emulation exists only in Chromium.
  it.skipIf(server.browser !== 'chromium')(
    'removes the chevron transition and the open animation',
    async () => {
      const session = cdp()
      try {
        await session.send('Emulation.setEmulatedMedia', {
          features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
        })
        await Design.run({ globals: { theme: 'dark', density: 'compact' } })
        const canvas = within(document.body)
        expect(matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(true)

        const actions = canvas.getByRole('button', { name: 'Actions' })
        const indicator = part(collapsibleRoot(actions), 'indicator')
        // transition:none is explicit — not just a zeroed duration token.
        expect(getComputedStyle(indicator).transitionProperty).toBe('none')

        // Probe the open content rule directly: an open content part must
        // compute to animation-name none under reduced motion.
        const probe = document.createElement('div')
        probe.setAttribute('data-scope', 'collapsible')
        probe.setAttribute('data-part', 'content')
        probe.setAttribute('data-state', 'open')
        ;(document.querySelector('.oriole-preview') as HTMLElement).append(probe)
        expect(getComputedStyle(probe).animationName).toBe('none')
        probe.remove()

        // Toggling still works instantly: closed, then fully visible.
        const forms = canvas.getByRole('button', { name: 'Forms' })
        const formsRoot = collapsibleRoot(forms)
        await userEvent.click(forms)
        await expect.poll(() => formsRoot.dataset.state).toBe('open')
        const content = controlledContent(forms)
        await expect.poll(() => content.hasAttribute('hidden')).toBe(false)
        expect(canvas.getByRole('link', { name: 'Switch' })).toBeDefined()
      } finally {
        await session.send('Emulation.setEmulatedMedia', { features: [] })
      }
    },
  )
})

describe('Collapsible forced colors', () => {
  // CDP media emulation exists only in Chromium.
  it.skipIf(server.browser !== 'chromium')(
    'keeps the focus ring and the disabled row visible in forced colors',
    async () => {
      const session = cdp()
      try {
        await session.send('Emulation.setEmulatedMedia', {
          features: [{ name: 'forced-colors', value: 'active' }],
        })
        await Design.run({ globals: { theme: 'dark', density: 'compact' } })
        const canvas = within(document.body)
        expect(matchMedia('(forced-colors: active)').matches).toBe(true)

        const actions = canvas.getByRole('button', { name: 'Actions' })
        const disabled = canvas.getByRole('button', { name: 'Disabled' })
        const disabledRoot = collapsibleRoot(disabled)

        // Disabled: GrayText ink on trigger and indicator at full opacity.
        expect(getComputedStyle(disabled).opacity).toBe('1')
        expect(getComputedStyle(disabled).color).toBe(painted('GrayText'))
        expect(getComputedStyle(part(disabledRoot, 'indicator')).color).toBe(painted('GrayText'))
        expect(disabled).toHaveProperty('disabled', true)

        // Keyboard focus keeps a visible Highlight outline in forced colors.
        await userEvent.tab()
        expect(document.activeElement).toBe(actions)
        await expect.poll(() => getComputedStyle(actions).outlineStyle).toBe('solid')
        expect(getComputedStyle(actions).outlineColor).toBe(painted('Highlight'))
      } finally {
        await session.send('Emulation.setEmulatedMedia', { features: [] })
      }
    },
  )
})
