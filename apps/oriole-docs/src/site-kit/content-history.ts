// A RouterHistory adapter that keeps the router's own push/pop/hash behavior
// but restores scroll on the docs article pane (`main`) instead of the window
// — the document never scrolls under the fixed shell. Each history entry gets
// a private key in its state; the scroll listener records the outgoing offset
// against the active key because `set` runs after the route render, when the
// pane may already have been clamped.
import { browserHistory, type RouterHistory } from '@solidjs/router'
import { onSettled } from 'solid-js'

const scrollKey = 'orioleDocsScrollKey'

/**
 * Browser history with scroll restoration for the docs article pane instead
 * of the window.
 */
export function contentHistory(mount: HTMLElement): RouterHistory {
  const browser = browserHistory()
  const nativeHistory = window.history
  const positions = new Map<string, number>()
  const prefix = `${performance.timeOrigin}:${performance.now()}:`
  let sequence = 0
  const nextKey = () => prefix + sequence++
  const readKey = (): string | undefined => {
    const key: unknown = nativeHistory.state?.[scrollKey]
    return typeof key === 'string' ? key : undefined
  }
  const ensureKey = () => {
    const current = readKey()
    if (current !== undefined) return current
    const key = nextKey()
    nativeHistory.replaceState({ ...nativeHistory.state, [scrollKey]: key }, '')
    return key
  }
  let activeKey = ensureKey()
  const main = () => mount.querySelector<HTMLElement>('main')
  const remember = () => {
    const pane = main()
    if (pane) positions.set(activeKey, pane.scrollTop)
  }
  return {
    ...browser,
    set(next) {
      // Route content may have already shrunk before this history write; the
      // scroll listener captured the outgoing offset.
      const pane = main()
      if (pane && next.scroll !== false) pane.scrollTop = 0
      const key = next.replace ? activeKey : nextKey()
      const state = typeof next.state === 'object' && next.state !== null ? next.state : {}
      browser.set({ ...next, state: { ...state, [scrollKey]: key } })
      activeKey = key
      remember()
    },
    init(notify) {
      const previousRestoration = nativeHistory.scrollRestoration
      nativeHistory.scrollRestoration = 'manual'
      const onScroll = (event: Event) => {
        if (event.target === main()) remember()
      }
      mount.addEventListener('scroll', onScroll, true)
      const unbind = browser.init?.((value) => {
        const key = ensureKey()
        const restore = positions.get(key)
        activeKey = key
        notify(value)
        // A newly clicked native fragment has no saved position; leave the
        // browser's native jump alone.
        if (restore !== undefined) {
          onSettled(() => {
            const pane = main()
            if (pane && activeKey === key) pane.scrollTop = restore
          })
        }
      })
      return () => {
        mount.removeEventListener('scroll', onScroll, true)
        unbind?.()
        nativeHistory.scrollRestoration = previousRestoration
      }
    },
  }
}
