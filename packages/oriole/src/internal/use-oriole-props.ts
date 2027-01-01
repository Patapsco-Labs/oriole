import { merge, omit } from 'solid-js'

/**
 * The visual props every Oriole component shares: semantic `intent` (`none`,
 * `primary`, `success`, `warning`, `danger`), `variant` (`solid`, `outline`,
 * `minimal`) and `size` (`md`, `lg`).
 */
export interface OrioleVisualProps {
  /** Semantic intent: `"none"` (neutral), `"primary"`, `"success"`, `"warning"` or `"danger"`. */
  intent?: 'none' | 'primary' | 'success' | 'warning' | 'danger' | undefined
  /** Visual weight: `"solid"`, `"outline"` or `"minimal"`. */
  variant?: 'solid' | 'outline' | 'minimal' | undefined
  /** Control size relative to density: `"md"` (default) or `"lg"`, one step larger. */
  size?: 'md' | 'lg' | undefined
}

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
 * Split a component's props for its parts: `rootProps` is a reactive
 * pass-through for the root element — native attributes pass through
 * unchanged, `intent`, `variant` and `size` become `data-intent`,
 * `data-variant` and `data-size`, falling back to `defaults` (`size` defaults
 * to `md`), and Ark state props stay so `Ark.Root` can split machine props
 * from DOM props itself. Reads stay reactive — a changed prop updates the
 * rendered attributes.
 *
 * `arkProps` wraps each callback listed in `callbacks` so Ark's details-only
 * call becomes Oriole's value-first call: the wrapper dereferences the current
 * prop on every invocation (a swapped callback prop takes effect immediately)
 * and calls it as `callback(details[field], details)`. A missing callback is
 * a no-op, and the wrapped names are omitted from `rootProps` so the Oriole
 * signature never reaches the DOM. Internal; not part of the public API.
 */
export function useOrioleProps<
  Props extends object,
  const Callbacks extends CallbackMap<Props> = Record<never, never>,
>(
  props: Props & OrioleVisualProps,
  options: { defaults?: OrioleVisualProps; callbacks?: Callbacks } = {},
) {
  const callbacks = Object.entries(options.callbacks ?? {}) as [keyof Props & string, string][]
  const arkProps = Object.fromEntries(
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
  const callbackProps = new Set<PropertyKey>(callbacks.map(([key]) => key))
  const rootProps = merge(
    omit(
      props,
      (key) => key === 'intent' || key === 'variant' || key === 'size' || callbackProps.has(key),
    ),
    {
      get 'data-intent'() {
        return props.intent ?? options.defaults?.intent
      },
      get 'data-variant'() {
        return props.variant ?? options.defaults?.variant
      },
      get 'data-size'() {
        return props.size ?? options.defaults?.size ?? 'md'
      },
    },
  )
  return { rootProps, arkProps }
}
