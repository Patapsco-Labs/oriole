import { type OrioleVisualProps, useOrioleProps } from '../src/internal/use-oriole-props'

type Assignable<From, To> = From extends To ? true : false
type VisualProps = OrioleVisualProps & { name: string }
type NativeProps = { name: string }
type VisualArgs = Parameters<typeof useOrioleProps<VisualProps>>
type NativeArgs = Parameters<typeof useOrioleProps<NativeProps>>

/** A component with only native props can omit options altogether. */
export const nativeWithoutDefaults: Assignable<[NativeProps], NativeArgs> = true

/** Visual props need defaults even when all of the props are optional. */
export const visualWithoutOptions: Assignable<[VisualProps], VisualArgs> = false

/** Supplying options without defaults does not opt in. */
export const visualWithoutDefaults: Assignable<[VisualProps, { machineKeys: [] }], VisualArgs> =
  false

/** Opting into some declared visual props is not enough. */
export const visualWithPartialDefaults: Assignable<
  [VisualProps, { defaults: { intent: 'none'; variant: 'solid' } }],
  VisualArgs
> = false

/** An undefined value cannot act as a default. */
export const visualWithUndefinedDefault: Assignable<
  [VisualProps, { defaults: { intent: 'none'; variant: 'solid'; size: undefined } }],
  VisualArgs
> = false

/** Supplying all declared defaults is valid. */
export const visualWithDefaults: Assignable<
  [VisualProps, { defaults: { intent: 'none'; variant: 'solid'; size: 'md' } }],
  VisualArgs
> = true

/** Inference retains optional visual keys and only requires the ones declared. */
export function verifyInferredDefaults(props: Pick<OrioleVisualProps, 'size'> & NativeProps) {
  // @ts-expect-error The declared size prop needs a default even if its value is absent.
  useOrioleProps(props)
  useOrioleProps(props, { defaults: { size: 'md' } })
}
