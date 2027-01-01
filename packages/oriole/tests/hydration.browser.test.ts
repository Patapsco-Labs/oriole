import * as components from '@patapsco/oriole'
import { within } from '@solidjs/testing-library'
import { describe, expect, it } from 'vitest'
import { hydrationFixtureNames } from './hydration-app'

const cases = (['vite', 'precompiled'] as const).flatMap((setup) =>
  (['default', 'data', 'component'] as const).map((icon) => ({ setup, icon })),
)

/**
 * Renders the packaged Collapsible through real SSR and hydrates it under
 * `style-src-attr 'none'` — inline styles being blocked is the point: open
 * content must be fully visible from markup and stylesheet alone, and the open
 * reveal is a clip-path animation that never reads Ark's inline `--height`
 * measurement.
 *
 * Two correctly matched builds of the same plain-JSX app
 * (`hydration-app.tsx`) prove server markup and client agree on
 * hydration keys: `vite` compiles `@patapsco/oriole` from `dist/solid` inline
 * with the fixture, `precompiled` runs `dist/server` + `dist/browser` — the
 * shipped artifacts. The icon modes cover the built-in chevron and both kinds
 * of `OrioleProvider` override.
 */
describe('Oriole hydration under a style attribute CSP', () => {
  it('has a hydration fixture for every public export', () => {
    expect([...hydrationFixtureNames].sort()).toEqual(Object.keys(components).sort())
  })

  it.each(cases)(
    'keeps open content fully visible before and after hydration, and toggles ($setup/$icon)',
    async ({ setup, icon: mode }) => {
      const frame = document.createElement('iframe')
      const loaded = new Promise<void>((resolvePromise, reject) => {
        frame.onload = () => resolvePromise()
        frame.onerror = () => reject(new Error('Hydration fixture failed to load'))
      })
      frame.src = `/__hydration?setup=${setup}&icon=${mode}`
      document.body.append(frame)
      try {
        await loaded
        const doc = frame.contentDocument
        const win = frame.contentWindow
        if (!doc || !win) throw new Error('Hydration fixture frame unavailable')

        // The style-attribute policy is actually enforced: the probe's inline
        // display:none is blocked, so it computes to block.
        const probe = doc.getElementById('policy-probe')
        if (!probe) throw new Error('missing CSP probe')
        expect(win.getComputedStyle(probe).display).toBe('block')

        const app = doc.getElementById('app')
        if (!app) throw new Error('missing hydration fixture root')
        expect(app.dataset.hydrated).toBeUndefined()

        const canvas = within(doc.body)
        const trigger = canvas.getByRole('button', { name: 'Documentation' })
        const contentId = trigger.getAttribute('aria-controls')
        expect(contentId).toBeTruthy()
        const content = doc.getElementById(contentId as string) as HTMLElement
        expect(content).not.toBeNull()
        expect(content).toHaveAttribute('data-part', 'content')

        // Capture every server-rendered element before hydration.
        const button = canvas.getByRole('button', { name: 'Apply' })
        const buttonLabel = button.querySelector('span')
        expect(buttonLabel).not.toBeNull()
        const panel = doc.getElementById('hydration-panel')
        expect(panel).not.toBeNull()
        const panelHeader = panel?.querySelector('header')
        const panelBody = panel?.querySelector('[data-part="body"]')
        const panelText = panel?.querySelector('p')
        expect(panelHeader).not.toBeNull()
        expect(panelBody).not.toBeNull()
        expect(panelText).not.toBeNull()
        const divider = doc.getElementById('hydration-divider')
        expect(divider).not.toBeNull()
        const standaloneIcon = canvas.getByRole('img', { name: 'Filter' })
        const standaloneSvg = standaloneIcon.querySelector('svg')
        expect(standaloneSvg).not.toBeNull()
        const switchInput = canvas.getByRole('switch', { name: 'Live updates' }) as HTMLInputElement
        expect(switchInput.tagName).toBe('INPUT')

        // Open before hydration: expanded, nothing hidden, the tall paragraph
        // and the link at their natural height.
        expect(trigger).toHaveAttribute('aria-expanded', 'true')
        expect(content).not.toHaveAttribute('hidden')
        const link = canvas.getByRole('link', { name: 'Getting started' })
        expect(link.getBoundingClientRect().height).toBeGreaterThan(0)
        const height = content.getBoundingClientRect().height
        expect(height).toBeGreaterThan(40)

        // The standalone stylesheet carries the icon rules the chevron draws.
        const icon = trigger.querySelector('[data-scope="icon"]') as HTMLElement
        expect(icon).not.toBeNull()
        expect(win.getComputedStyle(icon).width).toBe('16px')
        expect(win.getComputedStyle(icon).height).toBe('16px')
        const indicator = trigger.querySelector(
          '[data-scope="collapsible"][data-part="indicator"]',
        ) as HTMLElement
        expect(indicator).not.toBeNull()
        expect(indicator).toHaveAttribute('dir', 'rtl')
        // Open RTL chevron: rotate(90deg), regardless of direction.
        expect(win.getComputedStyle(indicator).transform).toBe('matrix(0, 1, -1, 0, 0, 0)')
        // RTL content indent lands on the inline-start (right) side.
        expect(win.getComputedStyle(content).paddingRight).toBe('32px')
        expect(win.getComputedStyle(content).paddingLeft).toBe('0px')
        const svg = icon.querySelector('svg') as SVGElement
        const path = icon.querySelector('path') as SVGElement
        expect(svg).not.toBeNull()
        expect(path).not.toBeNull()
        expect(svg.namespaceURI).toBe('http://www.w3.org/2000/svg')

        // Each mode renders its own markup before hydration.
        if (mode === 'default') {
          expect(path.getAttribute('d')).toBe('M8.5 5L15.5 12L8.5 19')
          expect(icon.querySelector('circle')).toBeNull()
        } else if (mode === 'data') {
          expect(path.getAttribute('d')).toBe('M7 4L17 12L7 20Z')
          const circle = icon.querySelector('circle') as SVGElement
          expect(circle).not.toBeNull()
          expect(circle.getAttribute('cx')).toBe('12')
          expect(circle.getAttribute('cy')).toBe('12')
          expect(circle.getAttribute('r')).toBe('1')
        } else {
          expect(svg.getAttribute('data-fixture-chevron')).toBe('component')
          expect(path.getAttribute('d')).toBe('M4 8L20 12L4 16Z')
        }

        // Hydrate through the built client bundle served by the middleware.
        const script = doc.createElement('script')
        script.type = 'module'
        const scriptLoaded = new Promise<void>((resolvePromise, reject) => {
          script.onload = () => resolvePromise()
          script.onerror = () => reject(new Error('Hydration client failed to load'))
        })
        script.src = `/__hydration-client?setup=${setup}`
        doc.body.append(script)
        await scriptLoaded
        await expect.poll(() => app.dataset.hydrated).toBe('true')
        expect(app.dataset.hydrationError).toBeUndefined()
        expect(app.dataset.warnings).toBe('')

        // Hydration claimed the very same nodes — no re-render.
        expect(canvas.getByRole('button', { name: 'Apply' })).toBe(button)
        expect(button.querySelector('span')).toBe(buttonLabel)
        expect(doc.getElementById('hydration-panel')).toBe(panel)
        expect(panel?.querySelector('header')).toBe(panelHeader)
        expect(panel?.querySelector('[data-part="body"]')).toBe(panelBody)
        expect(panel?.querySelector('p')).toBe(panelText)
        expect(doc.getElementById('hydration-divider')).toBe(divider)
        expect(canvas.getByRole('img', { name: 'Filter' })).toBe(standaloneIcon)
        expect(standaloneIcon.querySelector('svg')).toBe(standaloneSvg)
        expect(canvas.getByRole('switch', { name: 'Live updates' })).toBe(switchInput)
        expect(canvas.getByRole('button', { name: 'Documentation' })).toBe(trigger)
        expect(doc.getElementById(contentId as string)).toBe(content)
        expect(canvas.getByRole('link', { name: 'Getting started' })).toBe(link)
        expect(trigger.querySelector('[data-scope="icon"]')).toBe(icon)
        expect(icon.querySelector('svg')).toBe(svg)
        expect(icon.querySelector('path')).toBe(path)
        expect(trigger).toHaveAttribute('aria-expanded', 'true')
        expect(content).not.toHaveAttribute('hidden')
        expect(content.getBoundingClientRect().height).toBe(height)

        // Interactive components respond after hydration.
        button.click()
        await expect.poll(() => app.dataset.buttonClicks).toBe('1')
        switchInput.click()
        await expect.poll(() => switchInput.checked).toBe(true)

        // Close: Ark's hidden mechanics take over, independent of inline styles.
        trigger.click()
        await expect.poll(() => trigger.getAttribute('aria-expanded')).toBe('false')
        await expect.poll(() => content.hasAttribute('hidden')).toBe(true)
        await expect.poll(() => app.dataset.openChange).toBe('false')
        // Closed RTL chevron: rotate(180deg), pointing left.
        await expect
          .poll(() => win.getComputedStyle(indicator).transform)
          .toBe('matrix(-1, 0, 0, -1, 0, 0)')
        expect(canvas.queryByRole('link', { name: 'Getting started' })).toBeNull()

        // Reopen: the same link is reachable again at the same natural height.
        trigger.click()
        await expect.poll(() => trigger.getAttribute('aria-expanded')).toBe('true')
        await expect.poll(() => content.hasAttribute('hidden')).toBe(false)
        await expect.poll(() => app.dataset.openChange).toBe('true')
        await expect
          .poll(() => win.getComputedStyle(indicator).transform)
          .toBe('matrix(0, 1, -1, 0, 0, 0)')
        expect(canvas.getByRole('link', { name: 'Getting started' })).toBe(link)
        expect(content.getBoundingClientRect().height).toBe(height)
      } finally {
        frame.remove()
      }
    },
    60000,
  )
})
