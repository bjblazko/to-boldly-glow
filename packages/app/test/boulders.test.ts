import { describe, expect, it } from 'vitest'
import { bouldersModel } from '../src/missions/apollo11/boulders'

describe("Tranquility Base's boulders", () => {
  const ground = { latitude: 0.674, longitude: 23.473, radiusKm: 1735.5, heightAt: () => 0, bounds: { north: 0.74, south: 0.61, west: 23.37, east: 23.51 } }
  const la = (0.674 * Math.PI) / 180
  const lo = (23.473 * Math.PI) / 180
  const up = [Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la)]
  const heightOf = (v: Float32Array, i: number) => v[i * 9] * up[0] + v[i * 9 + 1] * up[1] + v[i * 9 + 2] * up[2]

  it('makes each boulder a broken rock sunk a third into the ground', () => {
    const model = bouldersModel([{ east: 50, north: 20, size: 1, seed: 7, turn: 0.3 }], ground)
    const count = model.description.vertexCount
    const heights = Array.from({ length: count }, (_, i) => heightOf(model.vertices, i))
    expect(Math.min(...heights)).toBeLessThan(-0.2)
    expect(Math.max(...heights)).toBeGreaterThan(0.25)
    expect(Math.max(...heights)).toBeLessThan(1)
  })

  it('shades it facet by facet, its facets facing out', () => {
    const model = bouldersModel([{ east: 0, north: 40, size: 2, seed: 3, turn: 0 }], ground)
    const v = model.vertices
    const rock = model.description.vertexCount
    const middle = [0, 1, 2].map((k) => Array.from({ length: rock }, (_, j) => v[j * 9 + k]).reduce((a, b) => a + b) / rock)
    let outward = 0
    for (let i = 0; i < rock; i++) if ([0, 1, 2].reduce((sum, k) => sum + (v[i * 9 + k] - middle[k]) * v[i * 9 + 3 + k], 0) > 0) outward++
    expect(outward / rock).toBeGreaterThan(0.9)
  })
})
