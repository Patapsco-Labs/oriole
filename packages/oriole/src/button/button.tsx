import type { JSX } from '@solidjs/web'
import { omit, Show } from 'solid-js'
import { Icon, type IconSource } from '../icon'
import { type OrioleVisualProps, useOrioleProps } from '../internal/use-oriole-props'
import { useBuiltInIcon } from '../oriole-provider'
import { parts } from './anatomy'

/** Button props shared by labeled and icon-only buttons. */
export interface ButtonBaseProps
  extends JSX.ButtonHTMLAttributes<HTMLButtonElement>,
    OrioleVisualProps {
  /** Decorative icon before the label; replaced by the loader while loading. */
  startIcon?: IconSource
  /** Decorative icon after the label. */
  endIcon?: IconSource
  /** Disable the button and show the loader while its action is pending. */
  loading?: boolean
}

/**
 * Native button attributes and Oriole styling. An icon-only button
 * (`iconOnly`) is square and must name itself with `aria-label`.
 */
export type ButtonProps = ButtonBaseProps &
  ({ iconOnly?: false } | { iconOnly: true; 'aria-label': string })

/** Run an action with a native button. Defaults to `type="button"`. */
export function Button(props: ButtonProps) {
  const nativeProps = omit(
    props,
    'startIcon',
    'endIcon',
    'loading',
    'iconOnly',
    'children',
    'type',
    'disabled',
    'aria-busy',
  )
  const styled = useOrioleProps(nativeProps, { defaults: { intent: 'none', variant: 'solid' } })
  const loader = useBuiltInIcon('loader')
  const leadingIcon = () => (props.loading ? loader() : props.startIcon)
  return (
    <button
      {...styled.rootProps}
      {...parts.root}
      type={props.type ?? 'button'}
      disabled={props.loading || props.disabled}
      aria-busy={props.loading ? 'true' : props['aria-busy']}
      data-icon-only={props.iconOnly ? '' : undefined}
    >
      <Show when={leadingIcon()}>
        {(icon) => <Icon icon={icon()} data-spin={props.loading ? '' : undefined} />}
      </Show>
      {props.loading && props.iconOnly ? undefined : props.children}
      <Show when={!(props.loading && props.iconOnly) && props.endIcon}>
        {(icon) => <Icon icon={icon()} />}
      </Show>
    </button>
  )
}
