import type { ModelData } from '../../spacecraft/modelFile'
import { HARDSTAND_M, LAUNCHER_BOTTOM_M } from './launchSite'

// Pad 39A under the mobile launcher, added to the launcher's model (so the tower's and the rocket's
// shadows fall on it, in the launcher's own shadow map): the mound the pad stands on, its flat
// hardstand 48 ft over the sea, the crawlerway's ramp up to it from the south, the flame trench cut
// north to south through it with the deflector under the rocket, the six pedestals the launcher
// stands on - all wearing the aerial photograph of the pad (launch-imagery.json), the hardstand's
// concrete and the trench where they are. In metres from the rocket's axis: the size of the mound
// and of its slopes are read off the photograph, the trench's (58 ft wide, 40 ft deep) and the
// pedestals' (22 ft tall) from the pad's description; where they stand APPROX.

type V3 = [number, number, number]

const TRENCH = { halfWidth: 8.85, south: -95, north: 45, floor: HARDSTAND_M - 12.2 }
const TOP = { west: -62, east: 62, south: -105, north: 75 }
const SLOPE = 3.5
const RAMP = { halfWidth: 24, grade: 0.05 }
const EXTENT = { west: -180, east: 180, south: -420, north: 200 }
// The launcher's six pedestals (its frame: x west, z north), 3 m square.
const PEDESTALS: [number, number][] = [[-19, -14], [19, -14], [-19, 3], [19, 3], [-19, 18], [19, 18]]

// The mobile launcher's deck over the pad (its frame, m; measured off its model): the sky it hides
// from the hardstand under it, but for the 45 ft square hole over the flame trench.
export const DECK = { x: [-21.8, 21.2] as [number, number], z: [-15.3, 34.5] as [number, number], hole: 6.85, underside: 0, top: HARDSTAND_M - LAUNCHER_BOTTOM_M }

// The ground's height over the sea (m) at a place east and north of the rocket.
export function padHeight(east: number, north: number): number {
  if (Math.abs(east) < TRENCH.halfWidth && north > TRENCH.south && north < TRENCH.north) return TRENCH.floor
  const de = Math.max(TOP.west - east, 0, east - TOP.east)
  const dn = Math.max(TOP.south - north, 0, north - TOP.north)
  const mound = HARDSTAND_M - Math.hypot(de, dn) / SLOPE
  const ramp = Math.abs(east) < RAMP.halfWidth && north < TOP.south ? HARDSTAND_M - (TOP.south - north) * RAMP.grade : 0
  return Math.max(0, mound, ramp)
}

// The grid's lines: every 2 m, and either side of every sharp edge (the trench's walls, the top's).
function lines(from: number, to: number, edges: number[]): number[] {
  const all = new Set<number>()
  for (let v = from; v <= to; v += 2) all.add(v)
  for (const edge of edges) for (const d of [-0.05, 0.05]) all.add(edge + d)
  return [...all].sort((a, b) => a - b)
}

// The photograph's uv at a place: `mount` is where the rocket stands in it (m from its middle).
type Uv = (east: number, north: number) => [number, number]

// The grid's corners: place, normal (from the neighbours' heights), uv.
function gridVertices(easts: number[], norths: number[], uv: Uv): number[] {
  const clampIndex = (list: number[], i: number) => Math.min(list.length - 1, Math.max(0, i))
  const at = (i: number, j: number) => padHeight(easts[clampIndex(easts, i)], norths[clampIndex(norths, j)])
  const slope = (list: number[], i: number, rise: number) => rise / (list[clampIndex(list, i + 1)] - list[clampIndex(list, i - 1)])
  const vertices: number[] = []
  for (let j = 0; j < norths.length; j++) {
    for (let i = 0; i < easts.length; i++) {
      const normal = normalOf(slope(easts, i, at(i + 1, j) - at(i - 1, j)), slope(norths, j, at(i, j + 1) - at(i, j - 1)))
      vertices.push(...toLauncher([easts[i], norths[j], at(i, j)]), ...toLauncherDirection(normal), ...uv(easts[i], norths[j]), 0)
    }
  }
  return vertices
}

function heightfield(uv: Uv): { vertices: number[]; indices: number[] } {
  const easts = lines(EXTENT.west, EXTENT.east, [-TRENCH.halfWidth, TRENCH.halfWidth])
  const norths = lines(EXTENT.south, EXTENT.north, [TRENCH.south, TRENCH.north])
  const indices: number[] = []
  const w = easts.length
  for (let j = 0; j < norths.length - 1; j++) {
    for (let i = 0; i < w - 1; i++) {
      const a = j * w + i
      indices.push(a, a + 1, a + w, a + 1, a + w + 1, a + w)
    }
  }
  return { vertices: gridVertices(easts, norths, uv), indices }
}

function normalOf(slopeEast: number, slopeNorth: number): V3 {
  const n: V3 = [-slopeEast, -slopeNorth, 1]
  const length = Math.hypot(...n)
  return [n[0] / length, n[1] / length, n[2] / length]
}

// East, north, up over the sea to the launcher's frame: x west, y up from its underside, z north.
const toLauncher = ([e, n, h]: V3): V3 => [-e, h - LAUNCHER_BOTTOM_M, n]
const toLauncherDirection = ([e, n, h]: V3): V3 => [-e, h, n]

// A box's faces (pedestals), in the launcher's frame, on the photograph's colour under it.
function box(min: V3, max: V3, uv: [number, number]): number[] {
  const faces: [V3, V3[]][] = [
    [[1, 0, 0], [[max[0], min[1], min[2]], [max[0], max[1], min[2]], [max[0], max[1], max[2]], [max[0], min[1], max[2]]]],
    [[-1, 0, 0], [[min[0], min[1], max[2]], [min[0], max[1], max[2]], [min[0], max[1], min[2]], [min[0], min[1], min[2]]]],
    [[0, 0, 1], [[max[0], min[1], max[2]], [max[0], max[1], max[2]], [min[0], max[1], max[2]], [min[0], min[1], max[2]]]],
    [[0, 0, -1], [[min[0], min[1], min[2]], [min[0], max[1], min[2]], [max[0], max[1], min[2]], [max[0], min[1], min[2]]]],
  ]
  return faces.flatMap(([normal, [a, b, c, d]]) => [a, b, c, a, c, d].flatMap((p) => [...p, ...normal, ...uv, 0]))
}

// The deflector under the rocket: a ridge across the trench, its two faces turning the exhaust north
// and south, from the trench's floor to 4 m under the hardstand.
function deflector(uv: [number, number]): number[] {
  const [w, top, bottom, reach] = [TRENCH.halfWidth - 0.2, HARDSTAND_M - 4, TRENCH.floor, 11]
  const face = (sign: 1 | -1): number[] => {
    const corners: V3[] = [[-w, 0, top], [w, 0, top], [w, sign * reach, bottom], [-w, sign * reach, bottom]].map(([e, n, h]) => toLauncher([e, n, h]))
    const slope = (top - bottom) / reach
    const normal = toLauncherDirection(normalOf(0, -sign * slope))
    const [a, b, c, d] = sign > 0 ? corners : [corners[1], corners[0], corners[3], corners[2]]
    return [a, b, c, a, c, d].flatMap((p) => [...p, ...normal, ...uv, 0])
  }
  return [...face(1), ...face(-1)]
}

// The pad's triangles, every corner in the given assembly, their indices after the launcher's.
function padGeometry(uv: Uv, assembly: number, base: number): { vertices: number[]; indices: number[] } {
  const field = heightfield(uv)
  const pedestals = PEDESTALS.flatMap(([x, z]) => box([x - 1.5, HARDSTAND_M - LAUNCHER_BOTTOM_M, z - 1.5], [x + 1.5, 0, z + 1.5], uv(-x, z)))
  const solids = [...pedestals, ...deflector(uv(0, -20))]
  const vertices = [...field.vertices, ...solids]
  for (let i = 8; i < vertices.length; i += 9) vertices[i] = assembly
  const solidStart = field.vertices.length / 9
  const indices = [...field.indices, ...Array.from({ length: solids.length / 9 }, (_, k) => solidStart + k)].map((index) => base + index)
  return { vertices, indices }
}

// The pad as more of the launcher's model: its own assembly, drawn with the photograph.
export function withPad(launcher: ModelData, uv: Uv, texture: string): ModelData {
  const description = launcher.description
  const pad = padGeometry(uv, description.assemblies.length, description.vertexCount)
  const vertices = new Float32Array(launcher.vertices.length + pad.vertices.length)
  vertices.set(launcher.vertices)
  vertices.set(pad.vertices, launcher.vertices.length)
  const indices = new Uint32Array(launcher.indices.length + pad.indices.length)
  indices.set(launcher.indices)
  indices.set(pad.indices, launcher.indices.length)
  return {
    description: {
      ...description,
      vertexCount: vertices.length / 9,
      indexCount: indices.length,
      indexFormat: 'uint32',
      assemblies: [...description.assemblies, { id: 'pad', explode: [0, 0, 0], kind: 'ground' }],
      draws: [...description.draws, { texture, firstIndex: launcher.indices.length, indexCount: pad.indices.length }],
      bounds: { min: [-EXTENT.east, -LAUNCHER_BOTTOM_M, EXTENT.south], max: [-EXTENT.west, description.bounds.max[1], Math.max(EXTENT.north, description.bounds.max[2])] },
    },
    vertices,
    indices,
  }
}
