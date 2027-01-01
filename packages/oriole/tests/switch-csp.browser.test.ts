import { within } from '@solidjs/testing-library'
import { describe, expect, it } from 'vitest'

/**
 * Renders the packaged Switch through real SSR (`--conditions=worker`), serves
 * it under `style-src-attr 'none'` from the Vitest Vite server (`/__switch-csp`,
 * see `switch-csp-fixture.ts`), then hydrates it with the packaged browser
 * build. Inline styles being blocked is the point: the hidden input must stay
 * hidden by stylesheet, and the machine must claim the same DOM on hydration.
 */
describe('Switch under a style attribute CSP', () => {
  it('keeps the server-rendered and hydrated input usable', async () => {
    const frame = document.createElement('iframe')
    const loaded = new Promise<void>((resolvePromise, reject) => {
      frame.onload = () => resolvePromise()
      frame.onerror = () => reject(new Error('Switch CSP fixture failed to load'))
    })
    frame.src = '/__switch-csp'
    document.body.append(frame)
    try {
      await loaded
      const doc = frame.contentDocument
      const win = frame.contentWindow
      if (!doc || !win) throw new Error('Switch CSP fixture frame unavailable')

      // The style-attribute policy is actually enforced: the probe's inline
      // display:none is blocked, so it computes to block.
      const probe = doc.getElementById('policy-probe')
      if (!probe) throw new Error('missing CSP probe')
      expect(win.getComputedStyle(probe).display).toBe('block')

      const app = doc.getElementById('app')
      if (!app) throw new Error('missing fixture root')
      expect(app.dataset.hydrated).toBeUndefined()

      const canvas = within(doc.body)
      const input = canvas.getByRole('switch', { name: 'Sync preferences' })
      expect(input.tagName).toBe('INPUT')

      // Hidden by stylesheet even with inline styles blocked.
      const style = win.getComputedStyle(input)
      expect(style.position).toBe('absolute')
      expect(style.width).toBe('1px')
      expect(style.height).toBe('1px')
      expect(style.margin).toBe('-1px')
      expect(style.padding).toBe('0px')
      expect(style.borderWidth).toBe('0px')
      expect(style.overflow).toBe('hidden')
      expect(style.clipPath).toBe('inset(50%)')
      expect(style.whiteSpace).toBe('nowrap')

      // Focusable and toggleable before hydration; no callback fires yet.
      input.focus()
      expect(doc.activeElement).toBe(input)
      input.click()
      expect((input as HTMLInputElement).checked).toBe(true)
      expect(app.dataset.checkedChange).toBeUndefined()
      input.click()
      expect((input as HTMLInputElement).checked).toBe(false)

      // Hydrate through a module script served by the Vite server.
      const script = doc.createElement('script')
      script.type = 'module'
      const scriptLoaded = new Promise<void>((resolvePromise, reject) => {
        script.onload = () => resolvePromise()
        script.onerror = () => reject(new Error('Switch CSP client failed to load'))
      })
      script.src = '/packages/oriole/tests/switch-csp-client.ts'
      doc.body.append(script)
      await scriptLoaded
      await expect.poll(() => app.dataset.hydrated).toBe('true')

      // Hydration claimed the very same input node — no re-render.
      expect(canvas.getByRole('switch', { name: 'Sync preferences' })).toBe(input)

      // Still hidden by stylesheet, still focusable, now machine-driven.
      expect(win.getComputedStyle(input).clipPath).toBe('inset(50%)')
      input.focus()
      expect(doc.activeElement).toBe(input)
      input.click()
      await expect.poll(() => app.dataset.checkedChange).toBe('true')
      expect((input as HTMLInputElement).checked).toBe(true)
      const root = input.closest('[data-scope="switch"][data-part="root"]')
      expect(root).not.toBeNull()
      expect((root as HTMLElement).dataset.state).toBe('checked')
    } finally {
      frame.remove()
    }
  })
})
