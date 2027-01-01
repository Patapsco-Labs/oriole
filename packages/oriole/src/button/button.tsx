import type { JSX } from '@solidjs/web'
import { omit } from 'solid-js'
import { parts } from './anatomy'

/** Props for the medium solid Button and its root part. */
export interface ButtonProps extends JSX.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Select the neutral or primary treatment. Defaults to none. */
  intent?: 'none' | 'primary'
}

function ButtonRoot(props: ButtonProps) {
  const nativeProps = omit(props, 'intent', 'type')
  return (
    <button
      {...nativeProps}
      {...parts.root}
      type={props.type ?? 'button'}
      data-intent={props.intent ?? 'none'}
      data-variant="solid"
      data-size="md"
    />
  )
}

/** Trigger an action with a native button. Use Button.Root for the same styled part. */
export const Button = Object.assign(ButtonRoot, { Root: ButtonRoot })
