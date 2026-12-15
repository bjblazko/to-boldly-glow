import { describe, expect, it } from 'vitest'
import { EDGE_FLOATS, FAR, float16, wornEdges } from '../src/spacecraft/wornEdges'

const VERTEX = 9
// A vertex: position, normal, uv (0), assembly 0.
const vertex = (p: number[], n: number[]) => [...p, ...n, 0, 0, 0]

// Two faces of a box meeting at a convex edge along z at x = 1, y = 1: the top (y = 1, normal up)
// and the side (x = 1, normal +x), each a 1 m square, their vertices split (own normals).
function convexCorner() {
  const top = [[0, 1, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1]].map((p) => vertex(p, [0, 1, 0]))
  const side = [[1, 1, 0], [1, 0, 0], [1, 0, 1], [1, 1, 1]].map((p) => vertex(p, [1, 0, 0]))
  return {
    vertices: Float32Array.from([...top, ...side].flat()),
    indices: Uint32Array.of(0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7),
  }
}

// A floor (y = 0) and a wall (x = 0) meeting in a concave fold.
function concaveFold() {
  const floor = [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]].map((p) => vertex(p, [0, 1, 0]))
  const wall = [[0, 0, 0], [0, 1, 0], [0, 1, 1], [0, 0, 1]].map((p) => vertex(p, [1, 0, 0]))
  return {
    vertices: Float32Array.from([...floor, ...wall].flat()),
    indices: Uint32Array.of(0, 2, 1, 0, 3, 2, 4, 6, 5, 4, 7, 6),
  }
}

const half = (bits: number) => {
  const sign = bits & 0x8000 ? -1 : 1
  const exponent = (bits >> 10) & 0x1f
  const fraction = bits & 0x3ff
  return exponent === 0 ? sign * 2 ** -14 * (fraction / 1024) : sign * 2 ** (exponent - 15) * (1 + fraction / 1024)
}

// Each vertex's edge data back as numbers: three distances and the kinds' code.
const edgesOf = (out: ReturnType<typeof wornEdges>, v: number) => Array.from(out.edges.slice(v * EDGE_FLOATS, v * EDGE_FLOATS + 4), half)
const kinds = (code: number) => [code % 3, Math.floor(code / 3) % 3, Math.floor(code / 9) % 3]

describe('float16', () => {
  it('writes half floats', () => {
    expect(half(float16(1))).toBe(1)
    expect(half(float16(0.004))).toBeCloseTo(0.004, 5)
    expect(half(float16(26))).toBe(26)
  })
})

describe('wornEdges', () => {
  it('marks the edge two faces share at a right angle as convex on both, with the distances to it', () => {
    const out = wornEdges(convexCorner())
    const triangles = out.indices.length / 3
    let marked = 0
    for (let t = 0; t < triangles; t++) {
      const corners = [0, 1, 2].map((k) => out.indices[t * 3 + k])
      const code = edgesOf(out, corners[0])[3]
      const convex = kinds(code).filter((kind) => kind === 1).length
      if (convex === 0) continue
      marked++
      // On the edge the distance to it is zero; across the face it grows to the face's width (1 m).
      const e = kinds(code).indexOf(1)
      const distances = corners.map((v) => edgesOf(out, v)[e])
      expect(Math.min(...distances)).toBe(0)
      expect(Math.max(...distances)).toBeCloseTo(1, 3)
    }
    expect(marked).toBe(2)
  })

  it('leaves an edge between narrow faces (a lever 5 mm thick) unrounded: the faces are all edge', () => {
    const narrow = convexCorner()
    // Squeeze both faces to 5 mm across the edge (x toward 1 on the top, y toward 1 on the side).
    for (let v = 0; v < 8; v++) {
      const at = v * VERTEX
      if (v < 4) narrow.vertices[at] = 1 - (1 - narrow.vertices[at]) * 0.005
      else narrow.vertices[at + 1] = 1 - (1 - narrow.vertices[at + 1]) * 0.005
    }
    const out = wornEdges(narrow)
    const codes = Array.from({ length: out.indices.length / 3 }, (_, t) => edgesOf(out, out.indices[t * 3])[3])
    expect(codes.flatMap(kinds).filter((kind) => kind === 1).length).toBe(0)
  })

  it('scales an outside model up: distances written in units of the scale (a hull seen from metres off)', () => {
    const out = wornEdges(convexCorner(), 4)
    const t = Array.from({ length: out.indices.length / 3 }, (_, i) => i).find((i) => kinds(edgesOf(out, out.indices[i * 3])[3]).includes(1))!
    const e = kinds(edgesOf(out, out.indices[t * 3])[3]).indexOf(1)
    const distances = [0, 1, 2].map((k) => edgesOf(out, out.indices[t * 3 + k])[e])
    expect(Math.max(...distances)).toBeCloseTo(0.25, 3)
  })

  it('at a larger scale wants wider faces beside an outer edge (3 cm faces at scale 4: left sharp)', () => {
    const narrow = convexCorner()
    for (let v = 0; v < 8; v++) {
      const at = v * VERTEX
      if (v < 4) narrow.vertices[at] = 1 - (1 - narrow.vertices[at]) * 0.03
      else narrow.vertices[at + 1] = 1 - (1 - narrow.vertices[at + 1]) * 0.03
    }
    const convexCount = (scale: number) => {
      const out = wornEdges(narrow, scale)
      return Array.from({ length: out.indices.length / 3 }, (_, t) => edgesOf(out, out.indices[t * 3])[3]).flatMap(kinds).filter((kind) => kind === 1).length
    }
    expect(convexCount(1)).toBe(2)
    expect(convexCount(4)).toBe(0)
  })

  it('marks a fold as concave', () => {
    const out = wornEdges(concaveFold())
    const codes = Array.from({ length: out.indices.length / 3 }, (_, t) => edgesOf(out, out.indices[t * 3])[3])
    expect(codes.flatMap(kinds).filter((kind) => kind === 2).length).toBe(2)
    expect(codes.flatMap(kinds).filter((kind) => kind === 1).length).toBe(0)
  })

  it('leaves faces meeting flat, and open borders, unmarked - far from any edge', () => {
    const flat = wornEdges({ vertices: convexCorner().vertices.slice(0, 4 * VERTEX), indices: Uint32Array.of(0, 2, 1, 0, 3, 2) })
    for (let v = 0; v < flat.vertices.length / VERTEX; v++) expect(edgesOf(flat, v)).toEqual([FAR, FAR, FAR, 0])
  })

  it('keeps the triangles in their order (the draws by texture stay as they are)', () => {
    const input = convexCorner()
    const out = wornEdges(input)
    expect(out.indices.length).toBe(input.indices.length)
    for (let i = 0; i < out.indices.length; i++) {
      const [a, b] = [input.indices[i], out.indices[i]]
      expect(Array.from(out.vertices.slice(b * VERTEX, b * VERTEX + 3))).toEqual(Array.from(input.vertices.slice(a * VERTEX, a * VERTEX + 3)))
    }
  })
})
