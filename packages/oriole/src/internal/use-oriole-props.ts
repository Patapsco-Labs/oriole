import { merge, omit } from 'solid-js'

/**
 * The shared visual props an Oriole component can opt into: semantic `intent`
 * (`none`, `primary`, `success`, `warning`, `danger`), `variant` (`solid`,
 * `outline`, `minimal`) and `size` (`md`, `lg`).
 */
export interface OrioleVisualProps {
  /** Semantic intent: `"none"` (neutral), `"primary"`, `"success"`, `"warning"` or `"danger"`. */
  intent?: 'none' | 'primary' | 'success' | 'warning' | 'danger' | undefined
  /** Visual weight: `"solid"`, `"outline"` or `"minimal"`. */
  variant?: 'solid' | 'outline' | 'minimal' | undefined
  /** Control size relative to density: `"md"` (default) or `"lg"`, one step larger. */
  size?: 'md' | 'lg' | undefined
}

// Distribute over unions so a visual prop declared on only one branch still needs a default.
type VisualKey<Props> = Props extends unknown ? keyof OrioleVisualProps & keyof Props : never

type VisualDefaults<Props> = {
  [Key in VisualKey<Props>]-?: NonNullable<OrioleVisualProps[Key]>
}

/**
 * The `useOrioleProps` options tuple: `options` is optional unless the
 * component's props declare visual props, each of which then requires a
 * default.
 */
type OrioleOptions<Props, MachineKey, Callbacks> = [VisualKey<NoInfer<Props>>] extends [never]
  ? [
      options?: {
        defaults?: OrioleVisualProps
        machineKeys?: readonly MachineKey[]
        callbacks?: Callbacks
      },
    ]
  : [
      options: {
        defaults: OrioleVisualProps & VisualDefaults<NoInfer<Props>>
        machineKeys?: readonly MachineKey[]
        callbacks?: Callbacks
      },
    ]

/**
 * The details type of an Oriole value-first callback
 * (`(value, details) => void`); `never` for props that are not callbacks.
 */
type CallbackDetails<Callback> =
  NonNullable<Callback> extends (value: never, details: infer Details) => unknown ? Details : never

/**
 * The `callbacks` option's shape: keys are value-first callback props, values
 * name the details field holding the value (for example
 * `{ onCheckedChange: 'checked' }`).
 */
type CallbackMap<Props> = {
  [Key in keyof Props as CallbackDetails<Props[Key]> extends never ? never : Key]?: Extract<
    keyof CallbackDetails<Props[Key]>,
    string
  >
}

/** The same callbacks in Ark's shape: each receives the details object alone. */
type ArkCallbacks<Props, Callbacks> = {
  [Key in keyof Callbacks & keyof Props]: (details: CallbackDetails<Props[Key]>) => void
}

/**
 * Split props by destination. Spread `machineProps` onto Ark's Root and
 * `elementProps` onto the part that renders an element. If the Root renders
 * an element, it can receive both.
 *
 * `machineKeys` declares which props are machine state, so only those reach
 * `machineProps`; `callbacks` maps each Oriole value-first callback to the
 * details field holding the value (for example
 * `callbacks: { onCheckedChange: 'checked' }`). Each adapter re-reads the
 * latest callback prop on every call — a swapped callback takes effect
 * immediately — and a missing callback is a no-op.
 *
 * `elementProps` keeps every remaining native attribute unchanged. A component
 * opts into translating each visual prop (`intent`, `variant`, `size`) to its
 * matching data attribute by supplying that prop's default in `defaults`. Every
 * visual prop declared by the component requires a default.
 *
 * Both bundles stay reactive — a changed prop updates the rendered
 * attributes. Internal; not part of the public API.
 */
export function useOrioleProps<
  Props extends object,
  const MachineKey extends Exclude<keyof Props, keyof OrioleVisualProps> = never,
  const Callbacks extends CallbackMap<Props> = Record<never, never>,
>(props: Props & OrioleVisualProps, ...rest: OrioleOptions<Props, MachineKey, Callbacks>) {
  const options = rest[0]
  const callbacks = Object.entries(options?.callbacks ?? {}) as [keyof Props & string, string][]
  const adaptedCallbacks = Object.fromEntries(
    callbacks.map(([key, field]) => [
      key,
      (details: Record<string, unknown>) => {
        const callback = props[key] as
          | ((value: unknown, details: Record<string, unknown>) => void)
          | undefined
        if (typeof callback === 'function') {
          callback(details[field], details)
        }
      },
    ]),
  ) as unknown as ArkCallbacks<Props, Callbacks>
  const callbackKeys = new Set<PropertyKey>(callbacks.map(([key]) => key))
  const machineKeys = new Set<PropertyKey>(options?.machineKeys)
  const machineState = omit(props, (key) => !machineKeys.has(key) || callbackKeys.has(key)) as Pick<
    Props,
    Exclude<MachineKey, keyof Callbacks>
  >
  const machineProps = merge(machineState, adaptedCallbacks)
  const { intent, variant, size } = options?.defaults ?? {}
  const elementProps = merge(
    omit(
      props,
      (key) =>
        key === 'intent' ||
        key === 'variant' ||
        key === 'size' ||
        machineKeys.has(key) ||
        callbackKeys.has(key),
    ) as Omit<Props, keyof OrioleVisualProps | MachineKey | keyof Callbacks>,
    intent === undefined
      ? {}
      : {
          get 'data-intent'() {
            return props.intent ?? intent
          },
        },
    variant === undefined
      ? {}
      : {
          get 'data-variant'() {
            return props.variant ?? variant
          },
        },
    size === undefined
      ? {}
      : {
          get 'data-size'() {
            return props.size ?? size
          },
        },
  )
  return { machineProps, elementProps }
}
