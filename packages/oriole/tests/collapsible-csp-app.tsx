import {
  Button,
  Collapsible,
  Divider,
  Icon,
  type IconData,
  OrioleProvider,
  Panel,
  Switch,
} from '@patapsco/oriole'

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
    <svg viewBox="0 0 24 24" data-fixture-chevron="component" aria-hidden="true">
      <path d="M4 8L20 12L4 16Z" />
    </svg>
  )
}

/** Props for HydrationApp. */
export interface HydrationAppProps {
  /** Which chevron OrioleProvider installs: `default`, `data` or `component`. */
  icon: string | null
  onButtonClick?: (() => void) | undefined
  onOpenChange?: ((open: boolean) => void) | undefined
}

/**
 * One plain-JSX app shared by the SSR entry and the hydration client so both
 * sides render the same tree — the thing a consumer's hydratable build does.
 */
export function HydrationApp(props: HydrationAppProps) {
  return (
    <OrioleProvider
      icons={
        props.icon === 'data'
          ? { chevronRight: dataChevron }
          : props.icon === 'component'
            ? { chevronRight: ComponentChevron }
            : {}
      }
    >
      <main>
        <Button id="hydration-button" onClick={props.onButtonClick}>
          <span>Apply</span>
        </Button>
        <Panel id="hydration-panel">
          <Panel.Header>Layers</Panel.Header>
          <Panel.Body>
            <p>Current layers</p>
          </Panel.Body>
        </Panel>
        <Divider id="hydration-divider" />
        <Icon id="hydration-icon" icon={dataChevron} aria-label="Filter" />
        <Switch id="hydration-switch">Live updates</Switch>
        <Collapsible
          id="hydration-collapsible"
          dir="rtl"
          trigger="Documentation"
          defaultOpen
          onOpenChange={props.onOpenChange}
        >
          <p>{tall}</p>
          <a href="#getting-started">Getting started</a>
        </Collapsible>
      </main>
    </OrioleProvider>
  )
}
