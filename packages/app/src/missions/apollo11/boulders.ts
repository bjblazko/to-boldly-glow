import type { ModelData } from '../../spacecraft/modelFile'
import { random, type Boulder } from './craterField'

// The boulders round Tranquility Base (craterField.ts's boulderField) as one model. Each a broken
// rock (no water ever wore them): a finely split sphere cut by several planes - its broken faces,
// with hard edges - its corners roughened, squat, shaded facet by facet; sunk a third into the
// ground. It wears the ground's photo where each of its corners is (the shader's regolith grain on it too). In
// metres in the Moon's own axes, from the site, as the ground and the terrain.

type V3 = [number, number, number]

const DEG = Math.PI / 180
// How much of a rock's height is in the ground.
const SUNK = 0.3
// Floats per vertex: place, normal, uv, assembly.
const STRIDE = 9

interface Sphere {
  points: V3[]
  faces: [number, number, number][]
}

const unit = (v: readonly number[]): V3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1
  return [v[0] / l, v[1] / l, v[2] / l]
}

// The icosahedron split `levels` times: shared corners, faces as their indices.
function sphere(levels: number): Sphere {
  const t = (1 + Math.sqrt(5)) / 2
  const points: V3[] = ([[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]] as V3[]).map(unit)
  let faces: [number, number, number][] = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]]
  for (let level = 0; level < levels; level++) {
    const middles = new Map<string, number>()
    const middle = (a: number, b: number) => {
      const key = a < b ? `${a}_${b}` : `${b}_${a}`
      if (!middles.has(key)) middles.set(key, points.push(unit(points[a].map((value, k) => value + points[b][k]))) - 1)
      return middles.get(key)!
    }
    faces = faces.flatMap(([a, b, c]) => {
      const [ab, bc, ca] = [middle(a, b), middle(b, c), middle(c, a)]
      return [[a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]] as [number, number, number][]
    })
  }
  return { points, faces }
}

// Big rocks finely, small ones coarsely (they are a few pixels).
const SPHERES = [sphere(1), sphere(2)]

// A rock's own shape: its axes stretched, cut by a few planes (its broken faces, their edges worn
// round by the fine mesh), a few broad lumps and dents.
interface Shape {
  seed: number
  axes: V3
  cuts: { towards: V3; at: number }[]
  lumps: { towards: V3; by: number; width: number }[]
}

function shapeOf(seed: number): Shape {
  const next = random(seed)
  const axes: V3 = [0.85 + next() * 0.4, 0.6 + next() * 0.35, 0.8 + next() * 0.4]
  const cuts = Array.from({ length: 10 }, () => ({ towards: unit([next() - 0.5, (next() - 0.2) * 0.9, next() - 0.5]), at: 0.5 + next() * 0.35 }))
  const lumps = Array.from({ length: 5 }, () => ({ towards: unit([next() - 0.5, next() - 0.5, next() - 0.5]), by: -0.1 + next() * 0.18, width: 3 + next() * 6 }))
  return { seed, axes, cuts, lumps }
}

// A point of the rock (its own frame, unit size) in a direction.
function surface(v: V3, shape: Shape): V3 {
  let r = 1
  for (const cut of shape.cuts) {
    const along = v[0] * cut.towards[0] + v[1] * cut.towards[1] + v[2] * cut.towards[2]
    if (along > cut.at) r = Math.min(r, cut.at / along)
  }
  for (const lump of shape.lumps) r += lump.by * Math.max(0, v[0] * lump.towards[0] + v[1] * lump.towards[1] + v[2] * lump.towards[2]) ** lump.width
  // Rough: each corner a little in or out by its own number (the same corner the same everywhere).
  const key = Math.round(v[0] * 1000) * 73856093 ^ Math.round(v[1] * 1000) * 19349663 ^ Math.round(v[2] * 1000) * 83492791
  r *= 0.95 + random(shape.seed ^ key)() * 0.1
  return [v[0] * r * shape.axes[0], v[1] * r * shape.axes[1], v[2] * r * shape.axes[2]]
}

export interface BoulderGround {
  latitude: number
  longitude: number
  radiusKm: number
  // The ground's height there (m over the site's level), and the tile's bounds for the photo's uv.
  heightAt: (east: number, north: number) => number | null
  bounds: { north: number; south: number; west: number; east: number }
}

interface Axes {
  east: V3
  north: V3
  up: V3
}

// The site's own axes in the Moon's: east, north, up.
function siteAxes(ground: BoulderGround): Axes {
  const [la, lo] = [ground.latitude * DEG, ground.longitude * DEG]
  const up: V3 = [Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la)]
  const east: V3 = [-Math.sin(lo), Math.cos(lo), 0]
  return { east, north: [up[1] * east[2] - up[2] * east[1], up[2] * east[0] - up[0] * east[2], up[0] * east[1] - up[1] * east[0]], up }
}

// Where on the ground's photo a place (m east and north of the site) is.
function photoUv(ground: BoulderGround, east: number, north: number): [number, number] {
  const radius = ground.radiusKm * 1000
  const longitude = ground.longitude + east / (radius * Math.cos(ground.latitude * DEG)) / DEG
  const latitude = ground.latitude + north / radius / DEG
  const { bounds } = ground
  return [(longitude - bounds.west) / (bounds.east - bounds.west), (bounds.north - latitude) / (bounds.north - bounds.south)]
}

// A boulder's vertices and triangles (indices from 0), in the Moon's axes.
interface Piece {
  vertices: number[]
  indices: number[]
}

// From the site's frame (m east, north, up) to the Moon's axes.
const inMoon = (axes: Axes, [e, n, h]: readonly number[]): number[] => [0, 1, 2].map((k) => axes.east[k] * e + axes.north[k] * n + axes.up[k] * h)

// One boulder's facets (place, normal, uv, assembly per corner; flat shaded, hard edges), or
// nothing off the ground. Each corner wears the ground's photo where it is, so the rock's foot is
// the ground's own colour; the facets near the ground shaded part as the ground (its normal toward
// up), so it does not stand out from it as a thing put down.
function boulderPiece(boulder: Boulder, ground: BoulderGround, axes: Axes): Piece | null {
  const height = ground.heightAt(boulder.east, boulder.north)
  if (height === null) return null
  const shape = shapeOf(boulder.seed)
  // Sunk so SUNK of its height is below the ground.
  const base = height + shape.axes[1] * boulder.size * (1 - 2 * SUNK)
  const { points: unitPoints, faces } = SPHERES[boulder.size > 0.4 ? 1 : 0]
  const [c, s] = [Math.cos(boulder.turn), Math.sin(boulder.turn)]
  const points = unitPoints.map((v): V3 => {
    const [x, y, z] = surface(v, shape)
    return [boulder.east + (x * c - z * s) * boulder.size, boulder.north - (x * s + z * c) * boulder.size, base + y * boulder.size]
  })
  const uvs = points.map(([e, n]) => photoUv(ground, e, n))
  // Faces wound east, north, up: right-handed, so they face out.
  const vertices = faces.flatMap(([a, b, d]) => {
    const [u, w] = [[0, 1, 2].map((k) => points[b][k] - points[a][k]), [0, 1, 2].map((k) => points[d][k] - points[a][k])]
    const facet = unit([u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]])
    const above = (points[a][2] + points[b][2] + points[d][2]) / 3 - height
    const groundward = 0.45 * (1 - Math.min(1, Math.max(0, above / (0.3 * boulder.size))))
    const normal = inMoon(axes, unit([facet[0] * (1 - groundward), facet[1] * (1 - groundward), facet[2] * (1 - groundward) + groundward]))
    return [a, b, d].flatMap((i) => [...inMoon(axes, points[i]), ...normal, uvs[i][0], uvs[i][1], 0])
  })
  return { vertices, indices: Array.from({ length: faces.length * 3 }, (_, i) => i) }
}

function pieces(boulders: readonly Boulder[], ground: BoulderGround): Piece {
  const axes = siteAxes(ground)
  const all: Piece = { vertices: [], indices: [] }
  for (const boulder of boulders) {
    const piece = boulderPiece(boulder, ground, axes)
    if (!piece) continue
    const first = all.vertices.length / STRIDE
    for (const v of piece.vertices) all.vertices.push(v)
    for (const i of piece.indices) all.indices.push(first + i)
  }
  return all
}

// The boulders as more of a model (the terrain): added after its own, drawn with the same photo -
// so they cast their shadows on it, in its own shadow map.
export function withBoulders(model: ModelData, boulders: readonly Boulder[], ground: BoulderGround): ModelData {
  const extra = pieces(boulders, ground)
  const base = model.description.vertexCount
  const vertices = new Float32Array(model.vertices.length + extra.vertices.length)
  vertices.set(model.vertices)
  vertices.set(extra.vertices, model.vertices.length)
  const indices = new Uint32Array(model.indices.length + extra.indices.length)
  indices.set(model.indices)
  indices.set(extra.indices.map((i) => base + i), model.indices.length)
  const draws = [{ ...model.description.draws[0], indexCount: indices.length }]
  return { description: { ...model.description, vertexCount: base + extra.vertices.length / STRIDE, indexCount: indices.length, draws }, vertices, indices }
}

export function bouldersModel(boulders: readonly Boulder[], ground: BoulderGround, texture = 'tranquility-albedo.jpg'): ModelData {
  const { vertices, indices } = pieces(boulders, ground)
  const extent = 600
  return {
    description: { vertexCount: vertices.length / STRIDE, indexCount: indices.length, indexFormat: 'uint32', assemblies: [{ id: 'rocks', explode: [0, 0, 0] }], draws: [{ texture, firstIndex: 0, indexCount: indices.length }], anchors: {}, bounds: { min: [-extent, -extent, -extent], max: [extent, extent, extent] } },
    vertices: new Float32Array(vertices),
    indices: Uint32Array.from(indices),
  }
}
