import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import type { TerrainTile } from '../../app/src/missions/apollo11/tranquilityTerrain'
import { groundHeight, smallCraters, sunShows } from '../src/ground'

const file = (name: string) => readFileSync(new URL(`../../app/public/data/apollo11/terrain/${name}`, import.meta.url))
const bytes = file('tranquility-heights.bin')
const raw = new Uint16Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength))
const spot: [number, number] = [-9.6, 4.4]
const craters = smallCraters([spot])
const heightAt = groundHeight(JSON.parse(file('tranquility.json').toString()) as TerrainTile, raw, craters)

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
