/// <reference types="vite/client" />
import { switchAnatomy } from '@ark-ui/solid/anatomy'
import { composeStories } from 'storybook-solidjs-vite'
import { afterEach, describe, expect, it } from 'vitest'
import * as buttonStories from '../src/button/button.stories'
import * as collapsibleStories from '../src/collapsible/collapsible.stories'
import * as dividerStories from '../src/divider/divider.stories'
import * as iconStories from '../src/icon/icon.stories'
import * as panelStories from '../src/panel/panel.stories'
import * as switchStories from '../src/switch/switch.stories'
import { elementsMissingOriolePart } from './ark-part-attributes'

// List at least one portable story per component for the part-name checks.
const coverage = {
  button: { module: buttonStories, stories: ['Solid'] },
  collapsible: { module: collapsibleStories, stories: ['Design', 'Composed', 'ContentMounting'] },
  divider: { module: dividerStories, stories: ['Orientations'] },
  icon: { module: iconStories, stories: ['Sources'] },
  panel: { module: panelStories, stories: ['Composed'] },
  switch: { module: switchStories, stories: ['Uncontrolled', 'Composed'] },
} as const

const storyModules = import.meta.glob('../src/*/*.stories.tsx')
const componentEntries = import.meta.glob(['../src/*/index.ts', '!../src/internal/index.ts'])

afterEach(() => {
  document.body.innerHTML = ''
})

describe('Oriole part names', () => {
  it('lists every component stories file', () => {
    expect(Object.keys(storyModules).sort()).toEqual(
      Object.keys(coverage)
        .map((name) => `../src/${name}/${name}.stories.tsx`)
        .sort(),
    )
  })

  it('lists at least one story for every component folder', () => {
    const coveredEntries = Object.entries(coverage)
      .filter(([, { stories }]) => stories.length > 0)
      .map(([name]) => `../src/${name}/index.ts`)
      .sort()
    expect(coveredEntries, 'Every component folder must list at least one story').toEqual(
      Object.keys(componentEntries).sort(),
    )
  })

  for (const [component, { module, stories }] of Object.entries(coverage)) {
    const composed = composeStories(module)
    for (const story of stories) {
      it(`${component}/${story}: no element wears an Ark part attribute without Oriole parts`, async () => {
        const run = (composed as Record<string, { run: (options?: object) => Promise<void> }>)[
          story
        ]
        if (!run) throw new Error(`missing story ${component}/${story}`)
        await run.run({ globals: { theme: 'dark', density: 'compact' } })
        expect(elementsMissingOriolePart(document.body)).toEqual([])
      })
    }
  }

  it('flags a bare Ark part attribute, requires both Oriole attributes, and exempts hidden inputs', () => {
    const ark = switchAnatomy.build()

    const bare = document.createElement('span')
    bare.setAttribute(ark.root.attr, 'fixture')
    const scopeOnly = document.createElement('span')
    scopeOnly.setAttribute(ark.control.attr, 'fixture')
    scopeOnly.setAttribute('data-scope', 'switch')
    const named = document.createElement('span')
    named.setAttribute(ark.thumb.attr, 'fixture')
    named.setAttribute('data-scope', 'switch')
    named.setAttribute('data-part', 'thumb')
    const hiddenInput = document.createElement('input')
    hiddenInput.setAttribute(ark.hiddenInput.attr, 'fixture')
    document.body.append(bare, scopeOnly, named, hiddenInput)

    const missing = elementsMissingOriolePart(document.body)
    expect(missing).toContain(bare)
    expect(missing).toContain(scopeOnly)
    expect(missing).not.toContain(named)
    expect(missing).not.toContain(hiddenInput)
    expect(missing).toHaveLength(2)
  })
})
