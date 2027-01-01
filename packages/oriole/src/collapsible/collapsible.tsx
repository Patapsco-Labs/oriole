import { Collapsible as ArkCollapsible } from '@ark-ui/solid/collapsible'
import type { JSX } from '@solidjs/web'
import { merge, omit } from 'solid-js'
import { Icon } from '../icon'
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

function CollapsibleContent(props: ArkCollapsible.ContentProps) {
  return <ArkCollapsible.Content {...props} {...parts.content} />
}

function CollapsibleChevron() {
  const chevron = useBuiltInIcon('chevronRight')
  return <Icon icon={chevron()} />
}

function CollapsibleGroup(props: CollapsibleProps) {
  const { machineProps, elementProps } = useOrioleProps(
    merge(omit(props, 'children', 'trigger'), {
      get defaultOpen() {
        // Zag's initial state is `open || defaultOpen`, so `defaultOpen` must
        // not reach the machine in controlled mode: it would override an
        // explicit `open={false}` on first render.
        return props.open === undefined ? props.defaultOpen : undefined
      },
    }),
    {
      machineKeys: ['id', 'open', 'defaultOpen', 'disabled'],
      callbacks: { onOpenChange: 'open' },
    },
  )
  return (
    <CollapsibleRoot {...elementProps} {...machineProps}>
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
