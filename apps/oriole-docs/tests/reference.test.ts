// Unit tests for the generated-reference build steps. The TypeDoc parser runs
// against a real conversion of the component sources — the same one the Vite
// plugin runs — so the assertions cannot drift from the code; the CSS and
// parts readers run against the real stylesheet and anatomy objects.

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { type JSONOutput, ReflectionKind } from 'typedoc'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  partDataAttributes as buttonAttributes,
  parts as buttonParts,
} from '../../../packages/oriole/src/button/anatomy'
import {
  partDataAttributes as collapsibleAttributes,
  parts as collapsibleParts,
} from '../../../packages/oriole/src/collapsible/anatomy'
import { convertProject, referenceProps } from '../src/site-kit/reference-props'
import { referenceParts, referenceVariables } from '../src/site-kit/reference-styles'

const orioleSrc = fileURLToPath(new URL('../../../packages/oriole/src', import.meta.url))
const optionsFile = fileURLToPath(new URL('../typedoc.json', import.meta.url))

let project: JSONOutput.ProjectReflection

beforeAll(async () => {
  project = await convertProject(
    [`${orioleSrc}/button/button.tsx`, `${orioleSrc}/collapsible/collapsible.tsx`],
    optionsFile,
  )
}, 60_000)

describe('generated component reference', () => {
  it('parses Button props, defaults and the conditional rule', () => {
    const { props, rules } = referenceProps(project, 'Button')
    const byName = new Map(props.map((prop) => [prop.name, prop]))

    // The app-owned prop layer only: native button attributes are folded into
    // the one-line note, so `children`, `onClick`, `title` etc. never appear,
    // and the redeclared `type`/`aria-label` show once each.
    expect(props.map((prop) => prop.name)).toEqual([
      'aria-label',
      'endIcon',
      'iconOnly',
      'intent',
      'loading',
      'size',
      'startIcon',
      'type',
      'variant',
    ])

    expect(byName.get('intent')?.type).toBe('"none" | "primary" | "success" | "warning" | "danger"')
    expect(byName.get('intent')?.defaultValue).toBe('"none"')
    expect(byName.get('variant')?.type).toBe('"solid" | "outline" | "minimal"')
    expect(byName.get('variant')?.defaultValue).toBe('"solid"')
    expect(byName.get('size')?.type).toBe('"md" | "lg"')
    expect(byName.get('size')?.defaultValue).toBe('"md"')

    // The iconOnly/aria-label discriminant collapses to single rows: the two
    // literals merge into boolean, and the rule is written out.
    expect(byName.get('iconOnly')?.type).toBe('boolean')
    expect(byName.get('iconOnly')?.defaultValue).toBe('false')
    expect(byName.get('iconOnly')?.description).toContain('aria-label')
    expect(byName.get('aria-label')?.type).toBe('string')
    expect(rules).toEqual(['`iconOnly` requires `aria-label`.'])

    expect(byName.get('startIcon')?.type).toBe('IconSource')
    expect(byName.get('endIcon')?.type).toBe('IconSource')
    expect(byName.get('loading')?.type).toBe('boolean')
    expect(byName.get('loading')?.defaultValue).toBe('false')
    expect(byName.get('loading')?.description).toContain('aria-busy')
    expect(byName.get('loading')?.description).toContain('aria-disabled')

    // The redeclared native `type` keeps the real union (Solid's internal
    // RemoveAttribute marker is presentation noise) and its Oriole default.
    expect(byName.get('type')?.type).toBe('"menu" | "button" | "submit" | "reset"')
    expect(byName.get('type')?.defaultValue).toBe('"button"')

    for (const prop of props) {
      expect(prop.description.length, prop.name).toBeGreaterThan(0)
    }
  })

  it('parses Collapsible props', () => {
    const { props } = referenceProps(project, 'Collapsible')
    const byName = new Map(props.map((prop) => [prop.name, prop]))

    // Machine props, Oriole's own props — native div attributes like
    // `accesskey` and `class` fold into the note and never appear.
    expect(props.map((prop) => prop.name)).toEqual([
      'children',
      'defaultOpen',
      'dir',
      'disabled',
      'id',
      'onOpenChange',
      'open',
      'trigger',
    ])

    expect(byName.get('id')?.type).toBe('string')
    expect(byName.get('id')?.description).toContain('machine')
    expect(byName.get('open')?.type).toBe('boolean')
    expect(byName.get('defaultOpen')?.type).toBe('boolean')
    expect(byName.get('defaultOpen')?.defaultValue).toBe('false')
    expect(byName.get('disabled')?.type).toBe('boolean')
    expect(byName.get('disabled')?.defaultValue).toBe('false')
    // The redeclared `dir` keeps Solid's alias; the internal RemoveAttribute
    // marker is presentation noise.
    expect(byName.get('dir')?.type).toBe('JSX.HTMLDir')
    expect(byName.get('dir')?.description).toContain('forwarded')
    expect(byName.get('trigger')?.type).toBe('JSX.Element')
    expect(byName.get('children')?.type).toBe('JSX.Element')
    expect(byName.get('onOpenChange')?.type).toBe(
      '(open: boolean, details: OpenChangeDetails) => void',
    )

    for (const prop of props) {
      expect(prop.description.length, prop.name).toBeGreaterThan(0)
    }
  })

  it('finds props on flat top-level declarations too', () => {
    // A single-entry conversion emits declarations flat at the project root —
    // promote the real Button module's children to simulate that shape.
    const module = project.children?.find((child) => child.name === 'button/button')
    const flat = {
      ...project,
      children: module?.children ?? [],
    } as JSONOutput.ProjectReflection
    expect(referenceProps(flat, 'Button')).toEqual(referenceProps(project, 'Button'))
  })

  it('fails naming the component when no props are generated', () => {
    expect(() => referenceProps(project, 'Missing')).toThrow(
      'Missing.MissingProps: no generated props',
    )
  })

  it('fails naming the prop when its description is missing', () => {
    const stub = {
      children: [
        {
          name: 'widget/widget',
          kind: ReflectionKind.Module,
          children: [
            {
              name: 'WidgetProps',
              children: [
                {
                  id: 1,
                  name: 'size',
                  kind: 1024,
                  flags: {},
                  type: { type: 'intrinsic', name: 'string' },
                },
              ],
            },
          ],
        },
      ],
    } as unknown as JSONOutput.ProjectReflection
    expect(() => referenceProps(stub, 'Widget')).toThrow('Widget.size: missing description')
  })

  it('reads Button component variables with size overrides', () => {
    const css = readFileSync(`${orioleSrc}/button/button.css`, 'utf8')
    const variables = referenceVariables('Button', 'button', css)
    const byName = new Map(variables.map((variable) => [variable.name, variable]))

    expect(variables.map((variable) => variable.name).sort()).toEqual([
      '--ori-button-gap',
      '--ori-button-height',
      '--ori-button-padding-x',
      '--ori-button-radius',
    ])
    expect(byName.get('--ori-button-height')?.defaultValue).toBe('var(--ptp-control-height-md)')
    expect(byName.get('--ori-button-height')?.overrides).toEqual([
      { condition: 'size="lg"', value: 'var(--ptp-control-height-lg)' },
    ])
    // calc() fallbacks survive balanced-paren extraction intact.
    expect(byName.get('--ori-button-padding-x')?.defaultValue).toBe('calc(var(--ptp-space) * 2.5)')
    expect(byName.get('--ori-button-padding-x')?.overrides).toEqual([
      { condition: 'size="lg"', value: 'var(--ptp-space-4)' },
    ])
    expect(byName.get('--ori-button-gap')?.defaultValue).toBe('calc(var(--ptp-space) * 1.5)')
    expect(byName.get('--ori-button-gap')?.overrides).toEqual([])
    expect(byName.get('--ori-button-radius')?.defaultValue).toBe('var(--ptp-radius)')
    expect(byName.get('--ori-button-height')?.description).toBe('Control height.')
  })

  it('reads Collapsible component variables', () => {
    const css = readFileSync(`${orioleSrc}/collapsible/collapsible.css`, 'utf8')
    const variables = referenceVariables('Collapsible', 'collapsible', css)
    const byName = new Map(variables.map((variable) => [variable.name, variable]))

    expect(variables.map((variable) => variable.name).sort()).toEqual([
      '--ori-collapsible-indent',
      '--ori-collapsible-trigger-height',
    ])
    expect(byName.get('--ori-collapsible-trigger-height')?.defaultValue).toBe(
      'var(--ptp-control-height-md)',
    )
    expect(byName.get('--ori-collapsible-trigger-height')?.overrides).toEqual([])
    expect(byName.get('--ori-collapsible-trigger-height')?.description).toBe(
      'Minimum trigger height.',
    )
    expect(byName.get('--ori-collapsible-indent')?.defaultValue).toBe('var(--ptp-space-8)')
    expect(byName.get('--ori-collapsible-indent')?.description).toBe(
      'Content inline-start padding.',
    )
  })

  it('reads attribute conditions with single-quoted and unquoted selectors', () => {
    const css = [
      '[data-scope="widget"][data-part="root"] {',
      '  /* @description Gap. */',
      '  gap: var(--ori-widget-gap, 1px);',
      '}',
      "[data-scope='widget'][data-part='root'][data-size='lg'] {",
      '  gap: var(--ori-widget-gap, 2px);',
      '}',
      '[data-scope=widget][data-part=root][data-disabled] {',
      '  gap: var(--ori-widget-gap, 3px);',
      '}',
    ].join('\n')
    expect(referenceVariables('Widget', 'widget', css)).toEqual([
      {
        name: '--ori-widget-gap',
        defaultValue: '1px',
        overrides: [
          { condition: 'size="lg"', value: '2px' },
          { condition: 'disabled', value: '3px' },
        ],
        description: 'Gap.',
      },
    ])
  })

  it('fails naming the variable when its description is missing', () => {
    const css = '.x { padding: var(--ori-widget-gap, 1px) }'
    expect(() => referenceVariables('Widget', 'widget', css)).toThrow(
      'Widget.--ori-widget-gap: missing description',
    )
  })

  it('lists the parts each component really renders', () => {
    expect(referenceParts(buttonParts, buttonAttributes)).toEqual([
      {
        name: 'root',
        attributes: ['data-intent', 'data-variant', 'data-size', 'data-icon-only'],
      },
    ])

    const collapsible = referenceParts(collapsibleParts, collapsibleAttributes)
    expect(collapsible.map((part) => part.name)).toEqual([
      'root',
      'trigger',
      'indicator',
      'content',
    ])
    for (const part of collapsible) {
      expect(part.attributes).toEqual(['data-state', 'data-disabled'])
    }
  })
})
