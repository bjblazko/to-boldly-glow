import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import type { TerrainTile } from '../../app/src/missions/apollo11/tranquilityTerrain'
import { groundHeight, groundSectors, ringRadii, smallCraters, sunShows } from '../src/ground'

const file = (name: string) => readFileSync(new URL(`../../app/public/data/apollo11/terrain/${name}`, import.meta.url))
const bytes = file('tranquility-heights.bin')
const raw = new Uint16Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength))
const spot: [number, number] = [-9.6, 4.4]
const craters = smallCraters([spot])
const tile = JSON.parse(file('tranquility.json').toString()) as TerrainTile
const heightAt = groundHeight(tile, raw, craters)

it('is level under Eagle’s footpads', () => {
  for (const [east, north] of [[-4.45, 0], [4.45, 0], [0, 4.45], [0, -4.45]]) expect(Math.abs(heightAt(east, north))).toBeLessThan(0.01)
})

it('keeps the small craters off the crew’s places', () => {
  expect(craters.length).toBeGreaterThan(300)
  for (const { east, north, radius } of craters) expect(Math.hypot(east - spot[0], north - spot[1])).toBeGreaterThan(radius)
})

it('shades what lies behind a hill from the Sun, and only that', () => {
  const hill = (east: number) => (east > 10 && east < 12 ? 5 : 0)
  expect(sunShows(hill, [0.97, 0.25, 0], [5, 0])).toBe(0)
  expect(sunShows(hill, [0.97, 0.25, 0], [20, 0])).toBe(1)
})

it('covers the ground without a hole, every triangle facing up', () => {
  const sectors = groundSectors(tile, () => 0, [0.97, 0.25, 0])
  const areas = sectors.flatMap(({ positions: p, indices }) =>
    Array.from({ length: indices.length / 3 }, (_, t) => {
      const [a, b, c] = [0, 1, 2].map((k) => indices[t * 3 + k] * 3)
      return ((p[b + 2] - p[a + 2]) * (p[c] - p[a]) - (p[b] - p[a]) * (p[c + 2] - p[a + 2])) / 2
    }),
  )
  expect(Math.min(...areas)).toBeGreaterThan(-1e-6)
  const far = ringRadii().at(-1)!
  const sum = areas.reduce((all, area) => all + area, 0)
  // The outermost ring has 144 corners.
  expect(sum / (72 * far * far * Math.sin((2 * Math.PI) / 144))).toBeCloseTo(1, 4)
  expect(areas.length).toBeLessThan(80_000)
})
