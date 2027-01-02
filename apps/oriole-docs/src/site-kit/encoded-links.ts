import type { Navigator } from '@solidjs/router'

/**
 * A plain left-click — the only click in-app link handling may intercept.
 * Anything already handled (`defaultPrevented`), a non-primary button, or a
 * modifier that asks for a new tab/window or a download belongs to the
 * browser.
 */
export function isPlainClick(event: MouseEvent): boolean {
  return (
    !event.defaultPrevented &&
    event.button === 0 &&
    !event.metaKey &&
    !event.altKey &&
    !event.ctrlKey &&
    !event.shiftKey
  )
}

/**
 * Claims `link`-marked anchors under an encoded mount for client-side
 * navigation, returning an unbind function — or undefined when the mount's
 * path needs no percent-encoding and the router's own click claim works.
 *
 * The router matches its decoded base literally against the encoded
 * `location.pathname`, so under a mount like `/preview/caf%C3%A9%20docs/`
 * its claim never fires and `navigate()` falls back to a full reload. This
 * listener runs in the bubble phase after the anchor's own handlers (the
 * router's document handler early-outs under such a mount), decodes only
 * the base prefix — the destination's own encoding stays intact — and
 * navigates with `resolve: false` so the router treats the path as final.
 */
export function bindEncodedLinks(root: URL, navigate: Navigator): (() => void) | undefined {
  const encodedBase = root.pathname.replace(/\/+$/, '')
  let base: string
  try {
    base = decodeURIComponent(encodedBase)
  } catch {
    return undefined
  }
  if (base === encodedBase) return undefined

  const onClick = (event: MouseEvent) => {
    if (!isPlainClick(event)) return
    const anchor = event
      .composedPath()
      .find((node): node is HTMLAnchorElement => node instanceof HTMLAnchorElement)
    if (
      !anchor ||
      anchor.target ||
      !anchor.hasAttribute('link') ||
      anchor.hasAttribute('download') ||
      (anchor.getAttribute('rel') ?? '').split(/\s+/).includes('external')
    ) {
      return
    }
    const url = new URL(anchor.href)
    if (url.origin !== window.location.origin) return
    const path = url.pathname
    if (path !== encodedBase && !path.startsWith(`${encodedBase}/`)) return
    const to = base + path.slice(encodedBase.length) + url.search + url.hash
    event.preventDefault()
    navigate(to, { resolve: false })
  }
  document.addEventListener('click', onClick)
  return () => document.removeEventListener('click', onClick)
}
