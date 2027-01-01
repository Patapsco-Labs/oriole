type PartAttributes<Scope extends string, Part extends string> = {
  readonly 'data-scope': Scope
  readonly 'data-part': Part
}

type Parts<Scope extends string, Part extends string> = {
  readonly [Name in Part]: PartAttributes<Scope, Name>
}

/** Define the styling attributes for each part in a component's anatomy list. */
export function defineParts<const Scope extends string, const Part extends string>(
  scope: Scope,
  names: readonly Part[],
): Parts<Scope, Part> {
  return Object.fromEntries(
    names.map((name) => [name, { 'data-scope': scope, 'data-part': name }]),
  ) as Parts<Scope, Part>
}
