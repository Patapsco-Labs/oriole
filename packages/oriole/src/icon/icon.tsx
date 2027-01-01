import { dynamic, type JSX } from '@solidjs/web'
import { type Component, For, omit } from 'solid-js'
import { parts } from './anatomy'

/**
 * An icon as a list of `[tag, attributes]` pairs on a 24px grid, the format
 * Lucide and Tabler publish. Icon data is trusted input — each tag becomes a
 * real SVG element — so pass library- or app-authored data only; this is not
 * a markup sanitizer.
 */
export type IconData = readonly (readonly [
  tag: string,
  attributes: Readonly<Record<string, string | number | undefined>>,
])[]

/** What an `Icon` draws: icon data, or a Solid component that renders an svg. */
export type IconSource = IconData | Component

/** Props for Icon. */
export interface IconProps
  extends Omit<JSX.HTMLAttributes<HTMLSpanElement>, 'children' | 'role' | 'aria-hidden'> {
  /** The icon to draw: icon data, or a Solid component such as one from `@lucide/solid`. */
  icon: IconSource
  /** `md` is 16px, `lg` 20px. Defaults to `md`. */
  size?: 'md' | 'lg'
  /** Draw icon data as solid shapes with no stroke, for filled sets such as Tabler's. */
  filled?: boolean
}

function isIconComponent(icon: IconSource): icon is Component {
  return typeof icon === 'function'
}

/**
 * Draw an icon from any icon set at the current text color.
 *
 * Icon data renders inside a 24px svg with a 2px stroke and round ends; a node
 * overrides those defaults with its own attributes. A component renders as is —
 * it is expected to be a single root svg with an intrinsic `viewBox` drawing in
 * `currentColor`; the CSS sizes that svg but does not restyle it. Give the icon
 * an `aria-label` (or `aria-labelledby`) to expose it as an image; without a
 * label it is hidden from screen readers.
 */
export function Icon(props: IconProps) {
  const nativeProps = omit(props, 'icon', 'size', 'filled')
  const label = () =>
    Boolean(
      (typeof props['aria-label'] === 'string' && props['aria-label'].trim()) ||
        (typeof props['aria-labelledby'] === 'string' && props['aria-labelledby'].trim()),
    )
  const Source = dynamic(() => (isIconComponent(props.icon) ? props.icon : undefined))
  return (
    <span
      {...nativeProps}
      {...parts.root}
      data-size={props.size ?? 'md'}
      role={label() ? 'img' : undefined}
      aria-hidden={label() ? undefined : 'true'}
    >
      {isIconComponent(props.icon) ? (
        <Source />
      ) : (
        <svg
          viewBox="0 0 24 24"
          fill={props.filled ? 'currentColor' : 'none'}
          stroke={props.filled ? 'none' : 'currentColor'}
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <For each={props.icon}>
            {(node) => {
              const Node = dynamic(() => node[0])
              return <Node {...node[1]} />
            }}
          </For>
        </svg>
      )}
    </span>
  )
}
