import { mat4 } from 'gl-matrix'
import type { ModelData } from '../../spacecraft/modelFile'
import type { Site } from './lunarGround'

// Placing things on the ground round the landing site: in metres in the Moon's own axes from the
// site, as the terrain and its boulders (drawn with the ground's frame, siteGround.ts's groundAt).

type V3 = [number, number, number]
const DEG = Math.PI / 180

// The site's own directions in the Moon's axes: east, north, up.
export function siteAxes(site: Site): { east: V3; north: V3; up: V3 } {
  const [la, lo] = [site.latitude * DEG, site.longitude * DEG]
  const up: V3 = [Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la)]
  const east: V3 = [-Math.sin(lo), Math.cos(lo), 0]
  return { east, north: cross(up, east), up }
}

// A thing's frame on the ground: at `east`, `north` (m from the site) and `height` over the site's
// level, upright, its own +Z facing `facing` (degrees from north toward east), +Y up.
export function placeOnSite(site: Site, { east, north, height, facing }: { east: number; north: number; height: number; facing: number }): mat4 {
  const axes = siteAxes(site)
  const [c, s] = [Math.cos(facing * DEG), Math.sin(facing * DEG)]
  const z = [0, 1, 2].map((k) => axes.north[k] * c + axes.east[k] * s) as V3
  const x = cross(axes.up, z)
  const at = [0, 1, 2].map((k) => axes.east[k] * east + axes.north[k] * north + axes.up[k] * height)
  return mat4.fromValues(x[0], x[1], x[2], 0, axes.up[0], axes.up[1], axes.up[2], 0, z[0], z[1], z[2], 0, at[0], at[1], at[2], 1)
}

// A model with each assembly's vertices moved by its own frame (the things set out, each at its
// place); assemblies without a frame stay where they are.
export function withAssembliesPlaced(model: ModelData, frames: (mat4 | null)[]): ModelData {
  const vertices = Float32Array.from(model.vertices)
  for (let i = 0; i < vertices.length; i += 9) {
    const frame = frames[vertices[i + 8]]
    if (frame) placeVertex(vertices, i, frame)
  }
  const bounds = { min: [-1e4, -1e4, -1e4] as V3, max: [1e4, 1e4, 1e4] as V3 }
  return { ...model, vertices, description: { ...model.description, bounds } }
}

function placeVertex(v: Float32Array, i: number, m: mat4): void {
  const [x, y, z, nx, ny, nz] = v.slice(i, i + 6)
  for (let k = 0; k < 3; k++) {
    v[i + k] = m[k] * x + m[4 + k] * y + m[8 + k] * z + m[12 + k]
    v[i + 3 + k] = m[k] * nx + m[4 + k] * ny + m[8 + k] * nz
  }
}

function cross(a: V3, b: V3): V3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
}
