import { within } from '@solidjs/testing-library'
import { describe, expect, it } from 'vitest'

/**
 * Renders the packaged Collapsible through real SSR (`--conditions=worker`),
 * serves it under `style-src-attr 'none'` from the Vitest Vite server
 * (`/__collapsible-csp`, see `collapsible-csp-fixture.ts`), then hydrates it
 * with the packaged `solid` build as Vite compiles it in dev. That is a
 * different compile of the same source, so hydration ids must not depend on it.
 * Inline styles being blocked is the point: open content must be fully visible
 * from markup and stylesheet alone — the open reveal is a clip-path animation
 * that never reads Ark's inline `--height` measurement.
 *
 * The fixture covers the built-in chevron and both kinds of `OrioleProvider`
 * override: a consumer's icon data (`data`) and a consumer's icon component
 * (`component`). All must claim the server's icon markup on hydration.
 */
describe('Collapsible under a style attribute CSP', () => {
  it.each(['default', 'data', 'component'] as const)(
    'keeps open content fully visible before and after hydration, and toggles (%s)',
    async (mode) => {
      const frame = document.createElement('iframe')
      const loaded = new Promise<void>((resolvePromise, reject) => {
        frame.onload = () => resolvePromise()
        frame.onerror = () => reject(new Error('Collapsible CSP fixture failed to load'))
      })
      frame.src = `/__collapsible-csp?icon=${mode}`
      document.body.append(frame)
      try {
        await loaded
        const doc = frame.contentDocument
        const win = frame.contentWindow
        if (!doc || !win) throw new Error('Collapsible CSP fixture frame unavailable')

        // The style-attribute policy is actually enforced: the probe's inline
        // display:none is blocked, so it computes to block.
        const probe = doc.getElementById('policy-probe')
        if (!probe) throw new Error('missing CSP probe')
        expect(win.getComputedStyle(probe).display).toBe('block')

        const app = doc.getElementById('app')
        if (!app) throw new Error('missing fixture root')
        expect(app.dataset.hydrated).toBeUndefined()

        const canvas = within(doc.body)
        const trigger = canvas.getByRole('button', { name: 'Documentation' })
        const contentId = trigger.getAttribute('aria-controls')
        expect(contentId).toBeTruthy()
        const content = doc.getElementById(contentId as string) as HTMLElement
        expect(content).not.toBeNull()
        expect(content).toHaveAttribute('data-part', 'content')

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

        // Hydrate through a module script served by the Vite server.
        const script = doc.createElement('script')
        script.type = 'module'
        const scriptLoaded = new Promise<void>((resolvePromise, reject) => {
          script.onload = () => resolvePromise()
          script.onerror = () => reject(new Error('Collapsible CSP client failed to load'))
        })
        script.src = '/packages/oriole/tests/collapsible-csp-client.tsx'
        doc.body.append(script)
        await scriptLoaded
        await expect.poll(() => app.dataset.hydrated).toBe('true')
        expect(app.dataset.hydrationError).toBeUndefined()
        expect(app.dataset.warnings).toBe('')

        // Hydration claimed the very same nodes — icon included — no
        // re-render, still open and fully visible at the same natural height.
        expect(canvas.getByRole('button', { name: 'Documentation' })).toBe(trigger)
        expect(canvas.getByRole('link', { name: 'Getting started' })).toBe(link)
        expect(trigger.querySelector('[data-scope="icon"]')).toBe(icon)
        expect(icon.querySelector('svg')).toBe(svg)
        expect(icon.querySelector('path')).toBe(path)
        expect(trigger).toHaveAttribute('aria-expanded', 'true')
        expect(content).not.toHaveAttribute('hidden')
        expect(content.getBoundingClientRect().height).toBe(height)

        // Close: Ark's hidden mechanics take over, independent of inline styles.
        trigger.click()
        await expect.poll(() => trigger.getAttribute('aria-expanded')).toBe('false')
        await expect.poll(() => content.hasAttribute('hidden')).toBe(true)
        await expect.poll(() => app.dataset.openChange).toBe('false')
        expect(canvas.queryByRole('link', { name: 'Getting started' })).toBeNull()

        // Reopen: the same link is reachable again at the same natural height.
        trigger.click()
        await expect.poll(() => trigger.getAttribute('aria-expanded')).toBe('true')
        await expect.poll(() => content.hasAttribute('hidden')).toBe(false)
        await expect.poll(() => app.dataset.openChange).toBe('true')
        expect(canvas.getByRole('link', { name: 'Getting started' })).toBe(link)
        expect(content.getBoundingClientRect().height).toBe(height)
      } finally {
        frame.remove()
      }
    },
  )
})
