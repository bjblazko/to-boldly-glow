import { describe, expect, it } from 'vitest'
import { levelled, loopOf } from '../src/exportMusic'

describe('loopOf', () => {
  it('begins where its end would go on', () => {
    const samples = Float32Array.from({ length: 20 }, (_, i) => i)
    const loop = loopOf(samples, 4, 10, 2)
    expect(loop).toHaveLength(10)
    expect(loop[0]).toBe(14)
    expect(loop[2]).toBe(6)
  })
})

describe('levelled', () => {
  it('brings the loudest moment to the level asked for', () => {
    expect(Math.max(...levelled(new Float32Array([0.5, -2, 1]), 0.9).map(Math.abs))).toBeCloseTo(0.9)
  })
})
