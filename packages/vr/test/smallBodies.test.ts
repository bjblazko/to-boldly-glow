import { describe, expect, it } from 'vitest'
import { FLOATS_PER_ASTEROID } from '../../app/src/smallBodies/asteroidPopulation'
import { thinned } from '../src/exportSmallBodies'

describe('thinned', () => {
  it('keeps whole orbits, one in every so many', () => {
    const all = Float32Array.from({ length: 5 * FLOATS_PER_ASTEROID }, (_, i) => Math.floor(i / FLOATS_PER_ASTEROID))
    const kept = thinned(all, 2)
    expect(kept.length).toBe(3 * FLOATS_PER_ASTEROID)
    expect([kept[0], kept[FLOATS_PER_ASTEROID], kept[2 * FLOATS_PER_ASTEROID]]).toEqual([0, 2, 4])
  })
})
