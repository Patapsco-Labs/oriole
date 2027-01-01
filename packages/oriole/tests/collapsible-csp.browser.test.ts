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
 */
describe('Collapsible under a style attribute CSP', () => {
  it('keeps open content fully visible before and after hydration, and toggles', async () => {
    const frame = document.createElement('iframe')
    const loaded = new Promise<void>((resolvePromise, reject) => {
      frame.onload = () => resolvePromise()
      frame.onerror = () => reject(new Error('Collapsible CSP fixture failed to load'))
    })
    frame.src = '/__collapsible-csp'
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

      // Hydration claimed the very same nodes — no re-render, still open and
      // fully visible at the same natural height.
      expect(canvas.getByRole('button', { name: 'Documentation' })).toBe(trigger)
      expect(canvas.getByRole('link', { name: 'Getting started' })).toBe(link)
      expect(trigger).toHaveAttribute('aria-expanded', 'true')
      expect(content).not.toHaveAttribute('hidden')
      expect(content.getBoundingClientRect().height).toBe(height)

      // Close: Ark's hidden mechanics take over, independent of inline styles.
      trigger.click()
      await expect.poll(() => trigger.getAttribute('aria-expanded')).toBe('false')
      await expect
        .poll(() =>
          content.hasAttribute('hidden')
            ? 'hidden'
            : `state=${content.getAttribute('data-state')} anim=${win.getComputedStyle(content).animationName} oc=${app.dataset.openChange} trig=${trigger.getAttribute('data-state')} html=${content.outerHTML.slice(0, 200)}`,
        )
        .toBe('hidden')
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
  })
})
