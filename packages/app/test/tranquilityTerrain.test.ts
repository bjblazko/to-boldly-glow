import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { terrainBlendZone, terrainHeight, tileCircle, tranquilityTerrain, type TerrainTile } from '../src/missions/apollo11/tranquilityTerrain'

const dir = new URL('../public/data/apollo11/terrain/', import.meta.url)
const tile = JSON.parse(readFileSync(new URL('tranquility.json', dir), 'utf8')) as TerrainTile
const bytes = readFileSync(new URL('tranquility-heights.bin', dir))
const raw = new Uint16Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength))
const terrain = tranquilityTerrain(tile, raw, { latitude: 0.67416, longitude: 23.47314, radiusKm: 1735.5 })
const v = terrain.vertices
const up = (() => {
  const [la, lo] = [(0.67416 * Math.PI) / 180, (23.47314 * Math.PI) / 180]
  return [Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la)]
})()
const heightOf = (i: number) => v[i * 9] * up[0] + v[i * 9 + 1] * up[1] + v[i * 9 + 2] * up[2]

describe("Tranquility Base's terrain", () => {
  it('puts the site on Eagle’s ground: the grid point nearest it within a metre of level', () => {
    let nearest = 0
    let best = Infinity
    for (let i = 0; i < terrain.description.vertexCount; i++) {
      const d = Math.hypot(v[i * 9], v[i * 9 + 1], v[i * 9 + 2])
      if (d < best) [best, nearest] = [d, i]
    }
    expect(best).toBeLessThan(12)
    expect(Math.abs(heightOf(nearest))).toBeLessThan(1.5)
  })

  it('has relief: craters some metres deep near the site', () => {
    const heights = Array.from({ length: terrain.description.vertexCount }, (_, i) => heightOf(i)).filter((_, i) => Math.hypot(v[i * 9], v[i * 9 + 1], v[i * 9 + 2]) < 800)
    expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(8)
  })

  it('sinks under the cap at its corners', () => {
    // The north-west corner: the first vertex. Curvature 3 km out drops ~2.6 m; sunk below that.
    const corner = heightOf(0) + Math.hypot(v[0], v[1], v[2]) ** 2 / (2 * 1735500)
    expect(corner).toBeLessThan(0)
  })

  it('faces up', () => {
    const middle = Math.floor(terrain.description.vertexCount / 2)
    const n = [v[middle * 9 + 3], v[middle * 9 + 4], v[middle * 9 + 5]]
    expect(n[0] * up[0] + n[1] * up[1] + n[2] * up[2]).toBeGreaterThan(0.9)
  })
})

describe("the terrain's height for a camera on it", () => {
  const height = terrainHeight(tile, raw, { latitude: 0.67416, longitude: 23.47314, radiusKm: 1735.5 })
  it('is level at the site and has relief round it, none off the tile', () => {
    expect(Math.abs(height(0, 0)!)).toBeLessThan(0.5)
    const around = [-300, -150, 150, 300].flatMap((e) => [-300, 150, 300].map((n) => height(e, n)!))
    expect(Math.max(...around) - Math.min(...around)).toBeGreaterThan(1)
    expect(height(5000, 0)).toBeNull()
  })
})

describe('the height a camera stands on, against the terrain as it is drawn', () => {
  const ground = { latitude: 0.67416, longitude: 23.47314, radiusKm: 1735.5 }
  const height = terrainHeight(tile, raw, ground)
  const R = ground.radiusKm * 1000
  const cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
  const eastAxis = (() => {
    const e = cross([0, 0, 1], up)
    const l = Math.hypot(...e)
    return e.map((x) => x / l)
  })()
  const northAxis = cross(up, eastAxis)
  const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

  // Out where the tile runs out to the cap's level a camera standing on the bare tile's heights
  // stood under the drawn ground (a tracking camera a kilometre out saw only ground).
  it('agrees with the drawn ground out to where the tile meets the cap', () => {
    const off: string[] = []
    for (let i = 0; i < terrain.description.vertexCount; i += 7) {
      const p = [v[i * 9], v[i * 9 + 1], v[i * 9 + 2]]
      const drawn = Math.hypot(p[0] + up[0] * R, p[1] + up[1] * R, p[2] + up[2] * R) - R
      const asked = height(dot(p, eastAxis), dot(p, northAxis))
      if (asked !== null && Math.abs(asked - drawn) > 2) off.push(`${dot(p, eastAxis).toFixed(0)} E ${dot(p, northAxis).toFixed(0)} N: ${asked.toFixed(1)} against ${drawn.toFixed(1)}`)
    }
    expect(off.slice(0, 5)).toEqual([])
  })
})

describe('the terrain handing over to the cap round it', () => {
  const ground = { latitude: 0.67416, longitude: 23.47314, radiusKm: 1735.5 }
  const R = ground.radiusKm * 1000
  const zone = terrainBlendZone(tile, ground)
  const circle = tileCircle(tile)

  it("names, from the site, the Moon's centre and the tile's middle, and a ring ending inside the cap's edge", () => {
    expect(Math.hypot(...zone.moonCentre)).toBeCloseTo(R, 0)
    expect(zone.moonCentre[0] * up[0] + zone.moonCentre[1] * up[1] + zone.moonCentre[2] * up[2]).toBeCloseTo(-R, 0)
    expect(Math.hypot(...zone.middle)).toBeGreaterThan(100)
    expect(Math.hypot(...zone.middle)).toBeLessThan(1500)
    expect(zone.from).toBeLessThan(zone.to)
    expect(zone.to).toBeLessThan(circle.radius)
  })

  it("is flat and sunk under the cap's level by its edge", () => {
    const middle = zone.middle
    const ahead: number[] = []
    for (let i = 0; i < terrain.description.vertexCount; i++) {
      const p = [v[i * 9], v[i * 9 + 1], v[i * 9 + 2]]
      const d = Math.hypot(p[0] - middle[0], p[1] - middle[1], p[2] - middle[2])
      if (d < circle.radius - 2 || d > circle.radius + 2) continue
      const drawn = Math.hypot(p[0] - zone.moonCentre[0], p[1] - zone.moonCentre[1], p[2] - zone.moonCentre[2]) - R
      ahead.push(drawn)
    }
    expect(ahead.length).toBeGreaterThan(10)
    expect(Math.max(...ahead)).toBeLessThan(-0.1)
  })
})
