import { renderToString } from '@solidjs/web'
import { HydrationApp } from './collapsible-csp-app'

/** SSR entry for the hydration fixture builds — renderToString emits `_hk` keys. */
export function render(icon: string | null) {
  return renderToString(() => <HydrationApp icon={icon} />)
}
