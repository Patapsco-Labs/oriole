import { blockedInlineStylesFixture } from './blocked-inline-styles-fixture.ts'

/** Serve deterministic client failures for the shared hydration fixture tests. */
export const blockedInlineStylesDiagnosticsFixture = blockedInlineStylesFixture({
  name: 'blocked-inline-styles-diagnostics',
  stylesheet: 'switch.css',
  render: () => '<p>Server content</p>',
  client(url) {
    const hydrated = `document.getElementById('app').dataset.hydrated = 'true'`
    switch (url.searchParams.get('scenario')) {
      case 'throw':
        return `console.error('client error before crash'); throw new Error('client crashed')`
      case 'warn':
        return `console.warn('client warning'); ${hydrated}`
      case 'error':
        return `console.error('client console error'); ${hydrated}`
      default:
        return hydrated
    }
  },
})
