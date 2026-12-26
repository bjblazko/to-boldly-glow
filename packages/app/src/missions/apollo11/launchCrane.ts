import type { ModelData } from '../../spacecraft/modelFile'

// The hammerhead crane on top of the launcher's tower (NASSP's model, part of its 'tower'): its jib
// stands there over the rocket, as when the stack was put together - and the rising Saturn V would
// fly through it. For the launch it is turned aside, a quarter turn about its mast, its jib out over
// the east (which way it stood on 16 July 1969: APPROX, not checked against the photographs).
// Found as the tower's pieces (triangles joined at shared corners) above 118 m that are narrow
// across and reach out beyond the tower's roof, or stand wholly above it.

const ABOVE_M = 118
const ROOF = { north: 16, south: 30, top: 122.5 }
const NARROW_M = 10.6
const MAST = { x: 0, z: 21.5 }
const FLOATS = 9

type Bounds = number[]

export function cornerKey(vertices: Float32Array, i: number): string {
  return `${vertices[i * FLOATS].toFixed(3)},${vertices[i * FLOATS + 1].toFixed(3)},${vertices[i * FLOATS + 2].toFixed(3)}`
}

// Joined pieces (union-find over corner places, a mesh may repeat its vertices).
export class Pieces {
  private readonly parent = new Map<string, string>()

  root(k: string): string {
    if (!this.parent.has(k)) this.parent.set(k, k)
    let r = k
    while (this.parent.get(r) !== r) r = this.parent.get(r)!
    this.parent.set(k, r)
    return r
  }

  join(keys: string[]): void {
    const first = this.root(keys[0])
    for (const k of keys.slice(1)) this.parent.set(this.root(k), first)
  }
}

function towerTopTriangles(model: ModelData): number[] {
  const tower = model.description.assemblies.findIndex((a) => a.id === 'tower')
  const { vertices, indices } = model
  const found: number[] = []
  for (let t = 0; t < indices.length; t += 3) {
    const corners = [indices[t], indices[t + 1], indices[t + 2]]
    if (vertices[corners[0] * FLOATS + 8] === tower && corners.every((i) => vertices[i * FLOATS + 1] >= ABOVE_M)) found.push(t)
  }
  return found
}

// A triangle of the jib's that NASSP joined to the roof's corners (a rail along its length): wholly
// above the roof, or wholly out over the rocket, and within the jib's width.
function jibRail(vertices: Float32Array, indices: ArrayLike<number>, t: number): boolean {
  const corners = [0, 1, 2].map((k) => indices[t + k] * FLOATS)
  const narrow = corners.every((o) => Math.abs(vertices[o]) < NARROW_M / 2)
  return narrow && (corners.every((o) => vertices[o + 1] > ROOF.top) || corners.every((o) => vertices[o + 2] < ROOF.north))
}

const isCrane = ([xLo, xHi, yLo, , zLo, zHi]: Bounds) => xHi - xLo < NARROW_M && (zLo < ROOF.north || zHi > ROOF.south || yLo > ROOF.top)

// Each piece's bounds (x, y, z: low, high), by its root.
function pieceBounds(model: ModelData, triangles: number[], pieces: Pieces): Map<string, Bounds> {
  const { vertices, indices } = model
  const bounds = new Map<string, Bounds>()
  for (const t of triangles) {
    const root = pieces.root(cornerKey(vertices, indices[t]))
    const b = bounds.get(root) ?? [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity]
    for (const i of [indices[t], indices[t + 1], indices[t + 2]]) widen(b, vertices, i)
    bounds.set(root, b)
  }
  return bounds
}

function widen(b: Bounds, vertices: Float32Array, i: number): void {
  for (let k = 0; k < 3; k++) {
    b[2 * k] = Math.min(b[2 * k], vertices[i * FLOATS + k])
    b[2 * k + 1] = Math.max(b[2 * k + 1], vertices[i * FLOATS + k])
  }
}

// The vertices of the crane's pieces.
export function craneVertices(model: ModelData): Set<number> {
  const { vertices, indices } = model
  const triangles = towerTopTriangles(model)
  const pieces = new Pieces()
  for (const t of triangles) pieces.join([0, 1, 2].map((k) => cornerKey(vertices, indices[t + k])))
  const bounds = pieceBounds(model, triangles, pieces)
  const ofCrane = (t: number) => isCrane(bounds.get(pieces.root(cornerKey(vertices, indices[t])))!) || jibRail(vertices, indices, t)
  const crane = new Set<number>()
  for (const t of triangles.filter(ofCrane)) for (let k = 0; k < 3; k++) crane.add(indices[t + k])
  return crane
}

// The launcher with its crane turned aside (a copy; the model itself untouched).
export function withCraneAside(model: ModelData): ModelData {
  const vertices = Float32Array.from(model.vertices)
  // A quarter turn about the mast: the jib, out over the rocket to the south, now out to the east
  // (x is west).
  for (const i of craneVertices(model)) {
    const o = i * FLOATS
    const [x, z] = [vertices[o] - MAST.x, vertices[o + 2] - MAST.z]
    vertices[o] = MAST.x + z
    vertices[o + 2] = MAST.z - x
    const [nx, nz] = [vertices[o + 3], vertices[o + 5]]
    vertices[o + 3] = nz
    vertices[o + 5] = -nx
  }
  return { ...model, vertices }
}
