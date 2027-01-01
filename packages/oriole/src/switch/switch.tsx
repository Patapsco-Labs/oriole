import { Switch as ArkSwitch } from '@ark-ui/solid/switch'
import type { JSX } from '@solidjs/web'
import { children, omit, Show } from 'solid-js'
import { useOrioleProps } from '../internal/use-oriole-props'
import { parts } from './anatomy'

/**
 * The details object Ark hands to Switch callbacks. `Switch`'s prop layer
 * passes it as the second `onCheckedChange` argument; the parts layer keeps
 * Ark's signature, where it is the only argument.
 */
export type SwitchCheckedChangeDetails = ArkSwitch.CheckedChangeDetails

/**
 * Props for the `Switch` prop layer: native label attributes plus Ark's
 * machine props. `for`/`htmlFor` are omitted — Ark points the rendered
 * `<label>` at its own hidden input, so the whole row is the click target.
 * `id` keeps Ark's `string` type rather than the generic `RemoveAttribute`
 * union because Ark uses it as the machine id. `aria-label`,
 * `aria-labelledby` and `aria-describedby` are routed to the hidden input,
 * the focusable element, not the root label.
 */
export interface SwitchProps
  extends Omit<JSX.LabelHTMLAttributes<HTMLLabelElement>, 'for' | 'htmlFor' | 'id'>,
    Pick<
      ArkSwitch.RootProps,
      | 'checked'
      | 'defaultChecked'
      | 'disabled'
      | 'invalid'
      | 'required'
      | 'name'
      | 'form'
      | 'value'
      | 'id'
    > {
  /** Receives the next checked value followed by Ark's details. */
  onCheckedChange?: ((checked: boolean, details: SwitchCheckedChangeDetails) => void) | undefined
}

function SwitchRoot(props: ArkSwitch.RootProps) {
  return <ArkSwitch.Root {...props} {...parts.root} />
}

function SwitchRootProvider(props: ArkSwitch.RootProviderProps) {
  return <ArkSwitch.RootProvider {...props} {...parts.root} />
}

function SwitchControl(props: ArkSwitch.ControlProps) {
  return <ArkSwitch.Control {...props} {...parts.control} />
}

function SwitchThumb(props: ArkSwitch.ThumbProps) {
  return <ArkSwitch.Thumb {...props} {...parts.thumb} />
}

function SwitchLabel(props: ArkSwitch.LabelProps) {
  return <ArkSwitch.Label {...props} {...parts.label} />
}

function SwitchHiddenInput(props: ArkSwitch.HiddenInputProps) {
  return <ArkSwitch.HiddenInput {...props} {...parts['hidden-input']} />
}

function SwitchWithLabel(props: SwitchProps) {
  const label = children(() => props.children)
  const { machineProps, elementProps } = useOrioleProps(
    omit(props, 'children', 'aria-label', 'aria-labelledby', 'aria-describedby'),
    {
      machineKeys: [
        'checked',
        'defaultChecked',
        'disabled',
        'invalid',
        'required',
        'name',
        'form',
        'value',
        'id',
      ],
      callbacks: { onCheckedChange: 'checked' },
    },
  )
  return (
    <SwitchRoot {...elementProps} {...machineProps}>
      <SwitchControl>
        <SwitchThumb />
      </SwitchControl>
      <Show when={label() != null && label() !== false && label() !== ''}>
        <SwitchLabel>{label()}</SwitchLabel>
      </Show>
      {/* Naming belongs on the focusable input: an explicit `aria-label`
          suppresses Ark's generated `aria-labelledby` (Ark's merge keeps the
          last non-undefined prop, so `false` is required — `undefined` would
          keep the generated one); an explicit `aria-labelledby` still wins. */}
      <SwitchHiddenInput
        aria-label={props['aria-label']}
        aria-labelledby={props['aria-labelledby'] ?? (props['aria-label'] ? false : undefined)}
        aria-describedby={props['aria-describedby']}
      />
    </SwitchRoot>
  )
}

/**
 * Turn a setting on or off right away, rendering a `<label>` row: track,
 * thumb, label text and Ark's hidden input. Works controlled (`checked` plus
 * `onCheckedChange`, which gets the next value first and Ark's details
 * second) or uncontrolled (`defaultChecked`).
 *
 * ```tsx
 * <Switch defaultChecked>Snap to grid</Switch>
 * <Switch checked={checked()} onCheckedChange={setChecked}>Live updates</Switch>
 * ```
 *
 * For unusual layouts, `Switch.Root`, `Switch.RootProvider`, `Switch.Control`,
 * `Switch.Thumb`, `Switch.Label` and `Switch.HiddenInput` compose by hand with
 * Ark's own prop signatures; `Switch.Context` exposes the machine state.
 */
export const Switch = Object.assign(SwitchWithLabel, {
  Root: SwitchRoot,
  RootProvider: SwitchRootProvider,
  Control: SwitchControl,
  Thumb: SwitchThumb,
  Label: SwitchLabel,
  HiddenInput: SwitchHiddenInput,
  Context: ArkSwitch.Context,
})
