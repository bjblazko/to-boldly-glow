import type { Mesh } from './ground'
import { pick } from './glb'

// What of a finely built model is worth drawing small: pieces (triangles that hang together) too short
// or too thin are left out.

// Corners at the same place count as one.
function corners({ positions }: Mesh): number[] {
  const at = new Map<string, number>()
  return Array.from({ length: positions.length / 3 }, (_, v) => {
    const key = [0, 1, 2].map((k) => Math.round(positions[v * 3 + k] * 1000)).join()
    if (!at.has(key)) at.set(key, v)
    return at.get(key)!
  })
}

// The triangles (each by its first index) of every piece.
export function piecesOf(mesh: Mesh): number[][] {
  const corner = corners(mesh)
  const parent = corner.map((_, i) => i)
  const root = (v: number): number => {
    while (parent[v] !== v) v = parent[v] = parent[parent[v]]
    return v
  }
  const { indices } = mesh
  for (let t = 0; t < indices.length; t += 3) for (const k of [1, 2]) parent[root(corner[indices[t + k]])] = root(corner[indices[t]])
  const pieces = new Map<number, number[]>()
  for (let t = 0; t < indices.length; t += 3) {
    const piece = root(corner[indices[t]])
    pieces.set(piece, [...(pieces.get(piece) ?? []), t])
  }
  return [...pieces.values()]
}

// Its three extents, the longest first.
function extents(mesh: Mesh, triangles: number[]): number[] {
  const corners = triangles.flatMap((t) => mesh.indices.slice(t, t + 3))
  return [0, 1, 2]
    .map((k) => corners.map((v) => mesh.positions[v * 3 + k]))
    .map((along) => along.reduce((a, b) => Math.max(a, b)) - along.reduce((a, b) => Math.min(a, b)))
    .sort((a, b) => b - a)
}

export function largeEnough(mesh: Mesh, long: number, thick: number): Mesh {
  const kept = piecesOf(mesh).filter((piece) => {
    const [longest, second] = extents(mesh, piece)
    return longest >= long && second >= thick
  })
  return pick(mesh, kept.flat())
}
