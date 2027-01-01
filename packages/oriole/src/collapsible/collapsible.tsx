import { Collapsible as ArkCollapsible, useCollapsibleContext } from '@ark-ui/solid/collapsible'
import { ark } from '@ark-ui/solid/factory'
import type { JSX } from '@solidjs/web'
import { omit, Show } from 'solid-js'
import { Icon } from '../icon'
import { parts as iconParts } from '../icon/anatomy'
import { builtInIcons } from '../internal/built-in-icons'
import { useOrioleProps } from '../internal/use-oriole-props'
import { useBuiltInIcon } from '../oriole-provider'
import { parts } from './anatomy'

/**
 * The details object Ark hands to Collapsible callbacks. `Collapsible`'s prop
 * layer passes it as the second `onOpenChange` argument; the parts layer
 * keeps Ark's signature, where it is the only argument.
 */
export type CollapsibleOpenChangeDetails = ArkCollapsible.OpenChangeDetails

/**
 * Props for the `Collapsible` prop layer: native div attributes plus Ark's
 * machine props. `id` keeps Ark's `string` type rather than the generic union
 * because Ark uses it as the machine id. A native `dir` lands on the root and
 * is forwarded to every part, where it overrides the direction Ark takes from
 * its `LocaleProvider` (LTR by default) — so RTL works either by setting `dir`
 * on the prop layer or by wrapping the subtree in Ark's `LocaleProvider`.
 */
export interface CollapsibleProps
  extends Omit<JSX.HTMLAttributes<HTMLDivElement>, 'id'>,
    Pick<ArkCollapsible.RootProps, 'id' | 'open' | 'defaultOpen' | 'disabled'> {
  /** The trigger row's label: text or non-interactive markup. Required. */
  trigger: JSX.Element
  /** Receives the next open value followed by Ark's details. */
  onOpenChange?: ((open: boolean, details: CollapsibleOpenChangeDetails) => void) | undefined
}

function CollapsibleRoot(props: ArkCollapsible.RootProps) {
  return <ArkCollapsible.Root {...props} {...parts.root} />
}

function CollapsibleRootProvider(props: ArkCollapsible.RootProviderProps) {
  return <ArkCollapsible.RootProvider {...props} {...parts.root} />
}

function CollapsibleTrigger(props: ArkCollapsible.TriggerProps) {
  return <ArkCollapsible.Trigger {...props} {...parts.trigger} />
}

function CollapsibleIndicator(props: ArkCollapsible.IndicatorProps) {
  return <ArkCollapsible.Indicator {...props} {...parts.indicator} />
}

// Stands in for Ark's Content, whose `Show` breaks hydration when a dev bundler
// meets prebuilt server code. Solid's compiler turns a plain `<Show>` into a
// ternary in production builds but not in dev ones, and the two take different
// hydration ids, so the client missed the server's element and closing never
// hid it. `keyed` opts out of that rewrite; `when` is a boolean, so it changes
// nothing else.
// The outer `ark.div` draws nothing: its `render` hands over Ark's reactive
// merge, which puts the caller's props over the machine's as Ark's Content does.
function CollapsibleContent(props: ArkCollapsible.ContentProps) {
  const api = useCollapsibleContext()
  return (
    <Show keyed when={!api().unmounted}>
      <ark.div
        {...api().getContentProps()}
        render={(machineProps) => (
          <ark.div {...machineProps(props)} {...parts.content} state={api().getContentState()} />
        )}
      />
    </Show>
  )
}

// During hydration only elements created through the `ark` static-element
// path can be claimed — `Icon`'s `For`/`dynamic` icon nodes (and any plain
// JSX element) are forbidden from creating DOM while claiming. The default
// chevron is therefore drawn as static `ark` markup mirroring Icon's output;
// `builtInIcons.chevronRight` attributes stay the single source.
function DefaultCollapsibleChevron() {
  return (
    <ark.span {...iconParts.root} data-size="md" aria-hidden="true">
      <ark.svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <ark.path
          d={builtInIcons.chevronRight[0][1].d}
          stroke-linecap={builtInIcons.chevronRight[0][1]['stroke-linecap']}
        />
      </ark.svg>
    </ark.span>
  )
}

function CollapsibleChevron() {
  const chevron = useBuiltInIcon('chevronRight')
  return chevron() === builtInIcons.chevronRight ? (
    <DefaultCollapsibleChevron />
  ) : (
    <Icon icon={chevron()} />
  )
}

function CollapsibleGroup(props: CollapsibleProps) {
  const { rootProps, arkProps } = useOrioleProps(
    omit(props, 'children', 'trigger', 'defaultOpen'),
    {
      callbacks: { onOpenChange: 'open' },
    },
  )
  return (
    <CollapsibleRoot
      {...rootProps}
      {...arkProps}
      // Zag's initial state is `open || defaultOpen`, so `defaultOpen` must
      // not reach the machine in controlled mode: it would override an
      // explicit `open={false}` on first render.
      defaultOpen={props.open === undefined ? props.defaultOpen : undefined}
    >
      <CollapsibleTrigger dir={props.dir}>
        <CollapsibleIndicator dir={props.dir} aria-hidden="true">
          <CollapsibleChevron />
        </CollapsibleIndicator>
        {props.trigger}
      </CollapsibleTrigger>
      <CollapsibleContent dir={props.dir}>{props.children}</CollapsibleContent>
    </CollapsibleRoot>
  )
}

/**
 * Show or hide content under a full-width trigger row: chevron indicator,
 * label text and collapsible content. Works controlled (`open` plus
 * `onOpenChange`, which gets the next value first and Ark's details second)
 * or uncontrolled (`defaultOpen`); an explicit `open` always wins over
 * `defaultOpen`.
 *
 * ```tsx
 * <Collapsible defaultOpen trigger="Actions">
 *   <a href="#">Button</a>
 * </Collapsible>
 * <Collapsible open={open()} onOpenChange={setOpen} trigger="Layers">
 *   …
 * </Collapsible>
 * ```
 *
 * For unusual layouts, `Collapsible.Root`, `Collapsible.RootProvider`,
 * `Collapsible.Trigger`, `Collapsible.Indicator` and `Collapsible.Content`
 * compose by hand with Ark's own prop signatures; `Collapsible.Context`
 * exposes the machine state.
 */
export const Collapsible = Object.assign(CollapsibleGroup, {
  Root: CollapsibleRoot,
  RootProvider: CollapsibleRootProvider,
  Trigger: CollapsibleTrigger,
  Indicator: CollapsibleIndicator,
  Content: CollapsibleContent,
  Context: ArkCollapsible.Context,
})
