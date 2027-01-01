import { ark } from '@ark-ui/solid/factory'
import { Collapsible } from '@patapsco/oriole/collapsible'
import type { IconData } from '@patapsco/oriole/icon'
import { OrioleProvider, type OrioleProviderProps } from '@patapsco/oriole/provider'
import { hydrate } from '@solidjs/web'

const app = document.getElementById('app')
if (!app) throw new Error('Missing Collapsible fixture root')
const tall =
  'Collapsible groups keep long reference text readable without pushing the rest of the sidebar out of view. '.repeat(
    3,
  )
const dataChevron = [
  ['path', { d: 'M7 4L17 12L7 20Z', fill: 'currentColor' }],
  ['circle', { cx: 12, cy: 12, r: 1 }],
] satisfies IconData

function ComponentChevron() {
  return (
    <ark.svg viewBox="0 0 24 24" data-fixture-chevron="component">
      <ark.path d="M4 8L20 12L4 16Z" />
    </ark.svg>
  )
}

const mode = new URLSearchParams(window.location.search).get('icon')
const icons: OrioleProviderProps['icons'] =
  mode === 'data'
    ? { chevronRight: dataChevron }
    : mode === 'component'
      ? { chevronRight: ComponentChevron }
      : {}

// `ark.*` elements go through the static-element claim path during hydration;
// plain JSX templates may not create DOM nodes while claiming.
const warnings: string[] = []
const warn = console.warn
console.warn = (...args: unknown[]) => {
  warnings.push(args.map(String).join(' '))
  warn.apply(console, args)
}
try {
  hydrate(
    () => (
      <OrioleProvider icons={icons}>
        <Collapsible
          defaultOpen
          trigger="Documentation"
          onOpenChange={(open) => {
            app.dataset.openChange = String(open)
          }}
        >
          <ark.p>{tall}</ark.p>
          <ark.a href="#getting-started">Getting started</ark.a>
        </Collapsible>
      </OrioleProvider>
    ),
    app,
  )
} catch (error) {
  app.dataset.hydrationError =
    error instanceof Error ? `${error.name}: ${error.message}\n${error.stack}` : String(error)
} finally {
  console.warn = warn
  app.dataset.warnings = warnings.join('\n')
}
app.dataset.hydrated = 'true'
