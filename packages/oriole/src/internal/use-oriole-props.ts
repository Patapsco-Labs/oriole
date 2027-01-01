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
 * Split a component's props into root props for its root element: native
 * attributes pass through, and `intent`, `variant` and `size` become
 * `data-intent`, `data-variant` and `data-size`, falling back to `defaults`
 * (`size` defaults to `md`). Reads stay reactive — a changed prop updates the
 * rendered attributes. Internal; not part of the public API.
 */
export function useOrioleProps<Props extends OrioleVisualProps>(
  props: Props,
  options: { defaults?: OrioleVisualProps } = {},
) {
  const rootProps = merge(omit(props, 'intent', 'variant', 'size'), {
    get 'data-intent'() {
      return props.intent ?? options.defaults?.intent
    },
    get 'data-variant'() {
      return props.variant ?? options.defaults?.variant
    },
    get 'data-size'() {
      return props.size ?? options.defaults?.size ?? 'md'
    },
  })
  return { rootProps }
}
