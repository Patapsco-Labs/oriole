import { merge, omit } from 'solid-js'

/** Hide the uncontrolled default from Zag whenever `open` is controlled. */
export function normalizeOpenProps<
  Props extends { open?: boolean | undefined; defaultOpen?: boolean | undefined },
>(props: Props) {
  return merge(omit(props, 'defaultOpen'), {
    get defaultOpen() {
      // Zag initializes with `open || defaultOpen`, so a default could override `false`.
      return props.open === undefined ? props.defaultOpen : undefined
    },
  })
}
