import filledNodes from '@tabler/icons/tabler-nodes-filled.json'
import outlineNodes from '@tabler/icons/tabler-nodes-outline.json'
import { describe, expect, it } from 'vitest'
import { tablerFilter, tablerStar } from './tabler-fixtures'

describe('tabler fixtures', () => {
  it('copies the published Tabler node data exactly', () => {
    expect(tablerFilter).toEqual(outlineNodes.filter)
    expect(tablerStar).toEqual(filledNodes.star)
  })
})
