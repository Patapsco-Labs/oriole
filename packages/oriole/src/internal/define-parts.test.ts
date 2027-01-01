import { describe, expect, it } from 'vitest'
import { defineParts } from './define-parts'

describe('defineParts', () => {
  it('returns data-scope and data-part attributes for each named part', () => {
    expect(defineParts('switch', ['root', 'thumb'])).toEqual({
      root: { 'data-scope': 'switch', 'data-part': 'root' },
      thumb: { 'data-scope': 'switch', 'data-part': 'thumb' },
    })
  })
})
