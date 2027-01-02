// The generated-reference contract shared by the build steps
// (reference-props, reference-styles, reference-plugin) and the view
// (reference-tables): plain JSON-serializable data, component-agnostic.

/** One row of a component's props table. */
export interface ReferenceProp {
  /** Prop name as declared, such as `iconOnly` or `aria-label`. */
  readonly name: string
  /** Rendered type, such as `"md" | "lg"` or `(open: boolean) => void`. */
  readonly type: string
  /** Rendered default from the prop's `@default` tag; absent when it has none. */
  readonly defaultValue?: string | undefined
  /** Doc comment with inline code kept as backticked text for the view to split. */
  readonly description: string
}

/** One row of a component's parts table. */
export interface ReferencePart {
  /** Part name from the anatomy list, such as `trigger`; `data-scope` and `data-part` are implicit. */
  readonly name: string
  /** The other data attributes the part really renders, such as `data-state`. */
  readonly attributes: readonly string[]
}

/** One conditional default of a component variable. */
export interface ReferenceVariableOverride {
  /** The selector condition in prop form, such as `size="lg"`. */
  readonly condition: string
  /** The fallback expression under that condition, such as `var(--ptp-control-height-lg)`. */
  readonly value: string
}

/** One row of a component's variables table. */
export interface ReferenceVariable {
  /** Variable name, such as `--ori-button-height`. */
  readonly name: string
  /** The base fallback expression as written, such as `var(--ptp-control-height-md)`. */
  readonly defaultValue: string
  /** Different fallbacks under conditional selectors, such as `size="lg"`. */
  readonly overrides: readonly ReferenceVariableOverride[]
  /** Variable doc from its `@description` comment. */
  readonly description: string
}

/** Everything a component's generated reference section renders. */
export interface ComponentReference {
  /** Rows of the props table. */
  readonly props: readonly ReferenceProp[]
  /** Prop interdependence rules written out, such as "`iconOnly` requires `aria-label`." */
  readonly rules: readonly string[]
  /** Native element whose attributes collapse into the note, such as `button`. */
  readonly nativeElement?: string | undefined
  /** Rows of the parts table. */
  readonly parts: readonly ReferencePart[]
  /** Rows of the variables table. */
  readonly variables: readonly ReferenceVariable[]
}
