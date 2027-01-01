import * as arkAnatomies from '@ark-ui/solid/anatomy'

/**
 * Every part attribute Ark can emit (`data-<scope>-<part>`), mapped to its
 * part name (`root`, `hiddenInput`, …).
 * Built from the installed anatomies so the styling-contract and part-name
 * checks can never pass on a stale, hardcoded list. Test-only.
 */
export const arkPartAttributes: ReadonlyMap<string, string> = new Map(
  (Object.values(arkAnatomies) as unknown[])
    .filter(
      (anatomy): anatomy is { build: () => Record<string, { attr: string }> } =>
        typeof anatomy === 'object' && anatomy !== null && 'build' in anatomy,
    )
    .flatMap((anatomy) =>
      Object.entries(anatomy.build()).map(([name, part]) => [part.attr, name] as const),
    ),
)

/**
 * Elements under `root` that carry an Ark part attribute but no Oriole
 * `data-scope`/`data-part`. Ark's hidden inputs are exempt — they are not
 * styled parts, only form plumbing.
 */
export function elementsMissingOriolePart(root: ParentNode): Element[] {
  const missing: Element[] = []
  const candidates = [...(root instanceof Element ? [root] : []), ...root.querySelectorAll('*')]
  for (const element of candidates) {
    const arkParts = [...element.attributes].filter(({ name }) => arkPartAttributes.has(name))
    if (arkParts.length === 0) continue
    const hiddenInput =
      element.localName === 'input' &&
      arkParts.some(({ name }) => arkPartAttributes.get(name) === 'hiddenInput')
    if (hiddenInput) continue
    if (!element.hasAttribute('data-scope') || !element.hasAttribute('data-part')) {
      missing.push(element)
    }
  }
  return missing
}
