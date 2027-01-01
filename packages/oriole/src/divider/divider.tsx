import type { JSX } from '@solidjs/web'
import { omit } from 'solid-js'
import { parts } from './anatomy'

/** Props for Divider. */
export interface DividerProps extends JSX.HTMLAttributes<HTMLHRElement> {
  /** `horizontal` (default) spans a column; `vertical` stretches inside a flex row. */
  orientation?: 'horizontal' | 'vertical'
}

/** Separate content with a 1px line. Renders a native `hr` separator, vertical included. */
export function Divider(props: DividerProps) {
  const nativeProps = omit(props, 'orientation')
  return (
    <hr
      {...nativeProps}
      {...parts.root}
      data-orientation={props.orientation ?? 'horizontal'}
      aria-orientation={props.orientation}
    />
  )
}
