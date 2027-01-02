// Component variables and parts for the reference section. Variables come
// from the component's own stylesheet: every `var(--ori-<scope>-*, fallback)`
// call under a base rule gives a name, a default and (with a `data-*` selector
// condition) an override row. Base declarations carry their doc as an
// immediately preceding `/* @description … */` comment. Parts come from the
// real anatomy objects — names are never re-derived from source text.

import { type Declaration, parse, type Rule } from 'postcss'
import type { ReferencePart, ReferenceVariable } from './reference-data'

/**
 * The parts table from a component's anatomy object and the attribute lists
 * declared beside it (`partDataAttributes`). `data-scope` and `data-part`
 * are implicit and not listed.
 */
export function referenceParts(
  anatomy: Readonly<Record<string, { readonly 'data-part': string }>>,
  attributes: Readonly<Record<string, readonly string[]>>,
): readonly ReferencePart[] {
  return Object.keys(anatomy).map((name) => ({ name, attributes: attributes[name] ?? [] }))
}

/** Prop name for a data attribute: `data-size` → `size`, `data-icon-only` → `iconOnly`. */
function attributeAsProp(name: string): string {
  return name.replace(/-([a-z])/g, (_match, letter: string) => letter.toUpperCase())
}

/**
 * The condition a declaration's rule selects on, such as `size="lg"`, or
 * undefined for a base rule. `data-scope`/`data-part` select parts, not
 * conditions; other `data-*` selectors read as the prop they set.
 */
function ruleCondition(decl: Declaration): string | undefined {
  const parent = decl.parent
  if (parent?.type !== 'rule') return undefined
  const matches = [
    ...(parent as Rule).selector.matchAll(
      /\[data-([a-z-]+)\s*(?:=\s*(?:"([^"]*)"|'([^']*)'|([^\s\]]+))\s*)?\]/gi,
    ),
  ]
    .map((match) => ({ name: match[1] ?? '', value: match[2] ?? match[3] ?? match[4] }))
    .filter((attr) => attr.name !== 'scope' && attr.name !== 'part')
  const attr = matches[0]
  if (!attr) return undefined
  const prop = attributeAsProp(attr.name)
  return attr.value === undefined ? prop : `${prop}="${attr.value}"`
}

/** The `var(--ori-<scope>-*, fallback)` calls inside one declaration's value. */
function variableCalls(
  component: string,
  scope: string,
  decl: Declaration,
): { name: string; fallback: string }[] {
  const calls: { name: string; fallback: string }[] = []
  const pattern = /var\(\s*(--ori-[a-z-]+)\s*(,|\))/g
  for (let match = pattern.exec(decl.value); match !== null; match = pattern.exec(decl.value)) {
    const name = match[1] as string
    if (!name.startsWith(`--ori-${scope}-`)) continue
    if (match[2] !== ',') {
      calls.push({ name, fallback: '' })
      continue
    }
    // The fallback may contain nested calls like `calc(var(--ptp-space) * 2)` —
    // scan to this var()'s balanced close rather than stopping at `)`.
    let depth = 1
    let end = pattern.lastIndex
    for (; end < decl.value.length && depth > 0; end += 1) {
      if (decl.value[end] === '(') depth += 1
      else if (decl.value[end] === ')') depth -= 1
    }
    if (depth !== 0) throw new Error(`${component}.${name}: unbalanced var() fallback`)
    calls.push({ name, fallback: decl.value.slice(pattern.lastIndex, end - 1).trim() })
  }
  return calls
}

/** The `@description` comment directly above a declaration, when present. */
function descriptionAbove(decl: Declaration): string | undefined {
  const previous = decl.prev()
  return previous?.type === 'comment' && previous.text.startsWith('@description')
    ? previous.text.slice('@description'.length).trim()
    : undefined
}

/**
 * The component variables declared in `css`, one row per `--ori-<scope>-*`
 * variable: base fallback plus overrides under conditional selectors like
 * `[data-size="lg"]`. `component` names failures, such as `Button`.
 */
export function referenceVariables(
  component: string,
  scope: string,
  css: string,
): readonly ReferenceVariable[] {
  const found = new Map<
    string,
    {
      defaultValue: string
      overrides: { condition: string; value: string }[]
      description?: string | undefined
    }
  >()
  parse(css).walkDecls((decl) => {
    const condition = ruleCondition(decl)
    for (const call of variableCalls(component, scope, decl)) {
      const entry = found.get(call.name) ?? { defaultValue: '', overrides: [] }
      if (condition === undefined) {
        if (!entry.defaultValue) entry.defaultValue = call.fallback
        entry.description ??= descriptionAbove(decl)
      } else if (
        !entry.overrides.some(
          (override) => override.condition === condition && override.value === call.fallback,
        )
      ) {
        entry.overrides.push({ condition, value: call.fallback })
      }
      found.set(call.name, entry)
    }
  })
  const variables: ReferenceVariable[] = [...found.entries()].map(([name, entry]) => {
    if (!entry.description) throw new Error(`${component}.${name}: missing description`)
    return {
      name,
      defaultValue: entry.defaultValue,
      overrides: entry.overrides,
      description: entry.description,
    }
  })
  variables.sort((a, b) => a.name.localeCompare(b.name))
  return variables
}
