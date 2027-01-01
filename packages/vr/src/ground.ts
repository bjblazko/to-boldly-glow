import { craterHeight, random, type Crater } from '../../app/src/missions/apollo11/craterField'
import { terrainHeight, type TerrainTile } from '../../app/src/missions/apollo11/tranquilityTerrain'
import { SITE, place } from './siteFrame'
import type { Vec3 } from '../../app/src/math/tuples'

// The ground one stands on. The web app's terrain has a point every few metres and shades the rest;
// in stereo, from a man's height, shading alone looks like a printed carpet - so the ground near
// the site gets real relief: worn craters from 30 cm across and a gentle unevenness.

export type HeightAt = (east: number, north: number) => number

const MOON_RADIUS = SITE.radiusKm * 1000
const SMALL = { seed: 19690720, reach: 70, count: 520, depth: 0.55 }
// Eagle's four footpads (m from the site), kept level so they stand on the ground.
const PADS: [number, number][] = [[-4.45, 0], [4.45, 0], [0, 4.45], [0, -4.45]]

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

// Worn small craters, kept off the places in `clear` (where Eagle, the crew and their things stand).
export function smallCraters(clear: readonly (readonly [number, number])[]): Crater[] {
  const next = random(SMALL.seed)
  const craters: Crater[] = []
  for (let tries = 0; craters.length < SMALL.count && tries < 20000; tries++) {
    // Denser toward the site, where one walks.
    const [angle, r] = [next() * Math.PI * 2, 3 + next() ** 0.75 * SMALL.reach]
    const [east, north] = [Math.cos(angle) * r, Math.sin(angle) * r]
    // Radii from 0.15 to 3.5 m, as 1 / r^2.
    const radius = 1 / (1 / 0.15 - next() * (1 / 0.15 - 1 / 3.5))
    const free = Math.hypot(east, north) > 6 + radius * 2 && clear.every(([e, n]) => Math.hypot(east - e, north - n) > 0.7 + radius * 1.6)
    if (free) craters.push({ east, north, radius })
  }
  return craters
}

// Smooth random unevenness: values at whole numbers, eased between, about -1 to 1.
function valueNoise(seed: number): (x: number, y: number) => number {
  const at = (i: number, j: number) => {
    let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ seed
    h = Math.imul(h ^ (h >>> 13), 1274126177)
    return ((h ^ (h >>> 16)) >>> 0) / 2147483648 - 1
  }
  return (x, y) => {
    const [i, j] = [Math.floor(x), Math.floor(y)]
    const [u, v] = [smooth(0, 1, x - i), smooth(0, 1, y - j)]
    return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v
  }
}

// The craters by the 4 m cells they reach into, for speed.
const CELL = 4
const cellOf = (east: number, north: number) => `${Math.floor(east / CELL)},${Math.floor(north / CELL)}`

function cellsReached({ east, north, radius }: Crater): string[] {
  const reach = radius * 2.2
  const from = (v: number) => Math.floor((v - reach) / CELL)
  const count = (v: number) => Math.floor((v + reach) / CELL) - from(v) + 1
  return Array.from({ length: count(east) }, (_, x) => Array.from({ length: count(north) }, (_, y) => `${from(east) + x},${from(north) + y}`)).flat()
}

function byCell(craters: readonly Crater[]): Map<string, Crater[]> {
  const cells = new Map<string, Crater[]>()
  for (const crater of craters) for (const key of cellsReached(crater)) cells.set(key, [...(cells.get(key) ?? []), crater])
  return cells
}

export function groundHeight(tile: TerrainTile, raw: Uint16Array, craters: readonly Crater[]): HeightAt {
  const terrain = terrainHeight(tile, raw, SITE)
  const [broad, middle, fine] = [valueNoise(1), valueNoise(2), valueNoise(3)]
  const cells = byCell(craters)
  const made = (east: number, north: number) => {
    const unevenness = 0.07 * broad(east / 6, north / 6) + 0.025 * middle(east / 1.7, north / 1.7) + 0.009 * fine(east / 0.55, north / 0.55)
    return unevenness + SMALL.depth * craterHeight(cells.get(cellOf(east, north)) ?? [], east, north)
  }
  return (east, north) => {
    const r = Math.hypot(east, north)
    const near = 1 - smooth(60, 110, r)
    // Eagle stands on the site's level: the terrain's broad shape comes in beyond its legs, and the
    // unevenness stops at its footpads.
    const base = (terrain(east, north) ?? -0.3) * smooth(5, 20, r)
    let uneven = near > 0 ? near * made(east, north) : 0
    for (const [e, n] of PADS) uneven *= smooth(0.45, 1.6, Math.hypot(east - e, north - n))
    return base + uneven - (r * r) / (2 * MOON_RADIUS)
  }
}

export function normalAt(heightAt: HeightAt, [east, north]: readonly [number, number], step: number): Vec3 {
  const de = (heightAt(east + step, north) - heightAt(east - step, north)) / (2 * step)
  const dn = (heightAt(east, north + step) - heightAt(east, north - step)) / (2 * step)
  const length = Math.hypot(de, 1, dn)
  return [-de / length, 1 / length, dn / length]
}

// How much of the Sun shows over the ground from a place (0 to 1): the terrain's own long shadows,
// worked out once - the headset's shadow map only reaches the things near by.
export function sunShows(heightAt: HeightAt, toSun: Vec3, [east, north]: readonly [number, number]): number {
  const flat = Math.hypot(toSun[0], toSun[2])
  const [de, dn, rise] = [toSun[0] / flat, -toSun[2] / flat, toSun[1] / flat]
  const start = heightAt(east, north) + 0.02
  let highest = -Infinity
  for (let d = 0.35; d < 900; d *= 1.16) highest = Math.max(highest, (heightAt(east + de * d, north + dn * d) - start) / d)
  // Softer than the Sun's half degree: the mesh cannot hold a sharper edge.
  return 1 - smooth(-0.012, 0.012, highest - rise)
}

export interface Mesh {
  positions: number[]
  normals: number[]
  uvs: number[]
  colors: number[]
  indices: number[]
}

const SECTORS = 12
// How many corners a ring has round the site: some 20 cm apart where one walks, none closer - slivers
// cost the headset as much as large triangles -, and fewer again far out. Each a whole multiple or
// half of the next (`strip`), and of the sectors.
const SPOKES = [{ to: 2, count: 72 }, { to: 4.5, count: 144 }, { to: 60, count: 288 }, { to: Infinity, count: 144 }]
const spokesAt = (r: number) => SPOKES.find(({ to }) => r <= to)!.count

// Rings: every 20 cm where one walks, then ever wider, out past the horizon (2.4 km away). Seen from a
// man's height the far ones lie closer together than the picture's points: drawing them costs a lot
// and shows nothing.
const WIDER = [{ to: 15, share: 0.022 }, { to: 60, share: 0.032 }, { to: Infinity, share: 0.06 }]
export function ringRadii(): number[] {
  const radii = [0]
  while (radii[radii.length - 1] < 4200) {
    const r = radii[radii.length - 1]
    radii.push(r + Math.max(0.2, r * WIDER.find(({ to }) => r <= to)!.share))
  }
  return radii
}

// The triangles between a ring's corners (from `a` on, `inner` steps) and the next one's (from `b`),
// which has as many, twice or half as many; counter-clockwise from above (spokes run clockwise, from
// north to east).
export function strip(a: number, inner: number, b: number, outer: number): number[] {
  const steps = Math.min(inner, outer)
  const [ia, ib] = [inner / steps, outer / steps]
  return Array.from({ length: steps }, (_, s) => {
    const [a0, b0] = [a + s * ia, b + s * ib]
    const [a1, b1] = [a0 + ia, b0 + ib]
    if (ib === 2) return [a0, b0 + 1, b0, a0, a1, b0 + 1, a1, b1, b0 + 1]
    if (ia === 2) return [a0, a0 + 1, b0, a0 + 1, b1, b0, a0 + 1, a1, b1]
    return [a0, a1, b1, a0, b1, b0]
  }).flat()
}

// The ground as a wheel round the site, cut into sectors (so what is behind is not drawn). Colour:
// red how much sun reaches it.
export function groundSectors(tile: TerrainTile, heightAt: HeightAt, toSun: Vec3): Mesh[] {
  const radii = ringRadii()
  const { bounds } = tile
  const metres = (MOON_RADIUS * Math.PI) / 180
  const addVertex = (mesh: Mesh, r: number, angle: number) => {
    const [east, north] = [Math.sin(angle) * r, Math.cos(angle) * r]
    const longitude = SITE.longitude + east / metres / Math.cos((SITE.latitude * Math.PI) / 180)
    const latitude = SITE.latitude + north / metres
    const sun = sunShows(heightAt, toSun, [east, north])
    mesh.positions.push(...place(east, north, heightAt(east, north)))
    mesh.normals.push(...normalAt(heightAt, [east, north], Math.max(0.1, r * 0.012)))
    mesh.uvs.push((longitude - bounds.west) / (bounds.east - bounds.west), (bounds.north - latitude) / (bounds.north - bounds.south))
    mesh.colors.push(sun, sun, sun, 1)
  }
  return Array.from({ length: SECTORS }, (_, sector) => {
    const mesh: Mesh = { positions: [], normals: [], uvs: [], colors: [], indices: [] }
    let before = { from: 0, steps: 0 }
    for (const r of radii) {
      const ring = { from: mesh.positions.length / 3, steps: spokesAt(r) / SECTORS }
      for (let s = 0; s <= ring.steps; s++) addVertex(mesh, r, ((sector + s / ring.steps) / SECTORS) * Math.PI * 2)
      if (before.steps > 0) mesh.indices.push(...strip(before.from, before.steps, ring.from, ring.steps))
      before = ring
    }
    return mesh
  })
}
