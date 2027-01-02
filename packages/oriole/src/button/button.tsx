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
  /**
   * Semantic intent.
   * @default "none"
   */
  intent?: OrioleVisualProps['intent']
  /**
   * Visual weight.
   * @default "solid"
   */
  variant?: OrioleVisualProps['variant']
  /**
   * Control size relative to density.
   * @default "md"
   */
  size?: OrioleVisualProps['size']
  /** Decorative icon before the label; replaced by the loader while loading. */
  startIcon?: IconSource
  /** Decorative icon after the label. */
  endIcon?: IconSource
  /**
   * Block activation and show the loader without taking the button out of the
   * tab order: `loading` sets `aria-busy` and `aria-disabled` while the
   * button stays focusable.
   * @default false
   */
  loading?: boolean
  /**
   * Native `type`; Oriole keeps the safe `button` so it never submits a form
   * by accident.
   * @default "button"
   */
  type?: JSX.ButtonHTMLAttributes<HTMLButtonElement>['type']
}

/**
 * Native button attributes and Oriole styling. An icon-only button
 * (`iconOnly`) is square and must name itself with `aria-label`.
 * @remarks `iconOnly` requires `aria-label`.
 */
export type ButtonProps = ButtonBaseProps &
  (
    | {
        /**
         * Labeled button: the content is its accessible name.
         * @default false
         */
        iconOnly?: false
      }
    | {
        /** Square icon-only button; must name itself with `aria-label`. */
        iconOnly: true
        /** Accessible name, required on an icon-only button. */
        'aria-label': string
      }
  )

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
    'aria-disabled',
    'ref',
  )
  const { elementProps } = useOrioleProps(nativeProps, {
    defaults: { intent: 'none', variant: 'solid', size: 'md' },
  })
  const loader = useBuiltInIcon('loader')
  const leadingIcon = () => (props.loading ? loader() : props.startIcon)
  const guardActivation = (button: HTMLButtonElement) => {
    // Enter in a form field also activates its default submit button with a click.
    button.addEventListener(
      'click',
      (event) => {
        if (!props.loading) return
        event.preventDefault()
        event.stopImmediatePropagation()
      },
      { capture: true },
    )
  }
  return (
    <button
      {...elementProps}
      {...parts.root}
      ref={[guardActivation, props.ref]}
      type={props.type ?? 'button'}
      disabled={props.disabled}
      aria-busy={props.loading ? 'true' : props['aria-busy']}
      aria-disabled={props.loading ? 'true' : props['aria-disabled']}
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
