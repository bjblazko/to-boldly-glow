// A model's hard edges, for its used look (docs/superpowers/specs/2026-12-15-used-look-design.md):
// where two triangles share an edge at a sharp angle the shader rounds the edge off (convex) or
// gathers dirt along it (concave). Triangles on such an edge get vertices of their own, each with
// its distance to the triangle's three edges (metres: the altitude at the opposite corner, zero on
// the edge - exact as the GPU interpolates it) and the edges' kinds; the rest keep theirs, far from
// any edge. The triangles stay in their order, so the draws by texture stay as they are.
// A scale widens it all for a model seen from metres off (a hull, a rocket): the distances are
// written in units of the scale (the shader's few millimetres become as many centimetres at 10),
// and an outer edge wants faces as much wider beside it.

const VERTEX = 9
export const EDGE_FLOATS = 4
// Distance written for an edge that is not hard (and for vertices off any): beyond any effect.
export const FAR = 64
// Edges sharper than this are hard; shorter than this are left alone (a switch's tiny facets).
const HARD = (35 * Math.PI) / 180
const SHORTEST = 0.003
// The least width of a face beside an outer edge for it to be rounded (metres at scale 1; three
// times the shader's rounding).
const NARROWEST = 0.012
// Two faces back to back (a thin plate's two sides) are no edge.
const FOLDED_FLAT = (170 * Math.PI) / 180
// Positions closer than this are one point (metres).
const WELD = 1e-4

export const enum EdgeKind {
  None = 0,
  Convex = 1,
  Concave = 2,
}

// A float as IEEE half precision bits (round to nearest).
export function float16(value: number): number {
  const f32 = new Float32Array([value])
  const bits = new Uint32Array(f32.buffer)[0]
  const sign = (bits >>> 16) & 0x8000
  const exponent = ((bits >>> 23) & 0xff) - 127 + 15
  const mantissa = bits & 0x7fffff
  if (exponent <= 0) return sign | (exponent < -10 ? 0 : ((mantissa | 0x800000) >> (1 - exponent)) + 0x1000 >> 13)
  if (exponent >= 31) return sign | 0x7bff
  return sign | ((exponent << 10) + ((mantissa + 0x1000) >> 13))
}

type Vec = [number, number, number]
const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const length = (v: Vec) => Math.hypot(v[0], v[1], v[2])

interface Mesh {
  vertices: Float32Array
  indices: Uint32Array | Uint16Array
}

function geometry({ vertices, indices }: Mesh) {
  const position = (v: number): Vec => [vertices[v * VERTEX], vertices[v * VERTEX + 1], vertices[v * VERTEX + 2]]
  const corner = (t: number, k: number) => position(indices[t * 3 + k])
  // Each triangle's face normal, turned to agree with its vertices' normals (the windings in the
  // models are not to be trusted).
  const faceNormal = (t: number): Vec | null => {
    const [a, b, c] = [corner(t, 0), corner(t, 1), corner(t, 2)]
    const n = cross(sub(b, a), sub(c, a))
    const size = length(n)
    if (size < 1e-12) return null
    const smooth = [0, 1, 2].reduce<Vec>((sum, k) => {
      const v = indices[t * 3 + k]
      return [sum[0] + vertices[v * VERTEX + 3], sum[1] + vertices[v * VERTEX + 4], sum[2] + vertices[v * VERTEX + 5]]
    }, [0, 0, 0])
    const sign = dot(n, smooth) < 0 ? -1 : 1
    return [(n[0] / size) * sign, (n[1] / size) * sign, (n[2] / size) * sign]
  }
  return { corner, faceNormal }
}

const key = (p: Vec) => `${Math.round(p[0] / WELD)},${Math.round(p[1] / WELD)},${Math.round(p[2] / WELD)}`

type Corner = (t: number, k: number) => Vec

// Every edge's triangles (as triangle * 3 + edge, edge e opposite corner e), by its welded ends.
function sharedEdges(corner: Corner, normals: (Vec | null)[]): Map<string, number[]> {
  const shared = new Map<string, number[]>()
  normals.forEach((normal, t) => {
    if (!normal) return
    for (let e = 0; e < 3; e++) {
      const [a, b] = [key(corner(t, (e + 1) % 3)), key(corner(t, (e + 2) % 3))]
      const id = a < b ? `${a}|${b}` : `${b}|${a}`
      const list = shared.get(id)
      if (list) list.push(t * 3 + e)
      else shared.set(id, [t * 3 + e])
    }
  })
  return shared
}

// Each triangle's three edges' kinds (edge e is the one opposite corner e).
function edgeKinds(mesh: Mesh, scale: number): Uint8Array {
  const triangles = mesh.indices.length / 3
  const { corner, faceNormal } = geometry(mesh)
  const normals = Array.from({ length: triangles }, (_, t) => faceNormal(t))
  const kinds = new Uint8Array(triangles * 3)
  for (const pair of sharedEdges(corner, normals).values()) {
    if (pair.length !== 2) continue
    const kind = kindOf(corner, normals, pair[0], pair[1])
    // An outer edge is rounded only on a face wide enough for it: on a narrow one (a lever, a
    // switch's facets) the face is all edge, its triangles turned every way.
    for (const id of pair) kinds[id] = kind === EdgeKind.Convex && altitude(corner, Math.floor(id / 3), id % 3) < NARROWEST * scale ? EdgeKind.None : kind
  }
  return kinds
}

function kindOf(corner: Corner, normals: (Vec | null)[], first: number, second: number): EdgeKind {
  const [t1, e1, t2, e2] = [Math.floor(first / 3), first % 3, Math.floor(second / 3), second % 3]
  const [n1, n2] = [normals[t1]!, normals[t2]!]
  const angle = Math.acos(Math.max(-1, Math.min(1, dot(n1, n2))))
  const along = sub(corner(t1, (e1 + 2) % 3), corner(t1, (e1 + 1) % 3))
  if (angle < HARD || angle > FOLDED_FLAT || length(along) < SHORTEST) return EdgeKind.None
  // The other face's far corner behind this face's plane: the edge sticks out.
  const beyond = dot(n1, sub(corner(t2, e2), corner(t1, (e1 + 1) % 3)))
  return beyond < 0 ? EdgeKind.Convex : EdgeKind.Concave
}

// A corner's distance to the opposite edge (the triangle's altitude there).
function altitude(corner: (t: number, k: number) => Vec, t: number, e: number): number {
  const [p, a, b] = [corner(t, e), corner(t, (e + 1) % 3), corner(t, (e + 2) % 3)]
  const base = sub(b, a)
  return length(cross(sub(p, a), base)) / Math.max(length(base), 1e-12)
}

interface Worn {
  vertices: Float32Array
  indices: Uint32Array
  edges: Uint16Array
}

// A triangle on a hard edge: its corners copied as vertices of its own, from `next`, with their
// distances to its edges and the edges' kinds.
function splitOff(mesh: Mesh, worn: Worn & { kinds: Uint8Array; scale: number }, t: number, next: number): void {
  const { kinds, scale } = worn
  const { corner } = geometry(mesh)
  const own = [0, 1, 2].map((e) => kinds[t * 3 + e])
  const code = own[0] + 3 * own[1] + 9 * own[2]
  const heights = [0, 1, 2].map((e) => altitude(corner, t, e) / scale)
  for (let k = 0; k < 3; k++) {
    const source = mesh.indices[t * 3 + k]
    worn.vertices.set(mesh.vertices.subarray(source * VERTEX, source * VERTEX + VERTEX), (next + k) * VERTEX)
    const distances = [0, 1, 2].map((e) => (own[e] === 0 ? FAR : e === k ? heights[e] : 0))
    worn.edges.set([...distances.map(float16), float16(code)], (next + k) * EDGE_FLOATS)
    worn.indices[t * 3 + k] = next + k
  }
}

export function wornEdges(mesh: Mesh, scale = 1): Worn {
  const kinds = edgeKinds(mesh, scale)
  const triangles = mesh.indices.length / 3
  const original = mesh.vertices.length / VERTEX
  const marked = Array.from({ length: triangles }, (_, t) => kinds[t * 3] + kinds[t * 3 + 1] + kinds[t * 3 + 2] > 0)
  const total = original + 3 * marked.filter(Boolean).length
  const worn: Worn = { vertices: new Float32Array(total * VERTEX), indices: Uint32Array.from(mesh.indices), edges: new Uint16Array(total * EDGE_FLOATS) }
  worn.vertices.set(mesh.vertices)
  const far = float16(FAR)
  for (let v = 0; v < original; v++) worn.edges.set([far, far, far, 0], v * EDGE_FLOATS)
  let next = original
  for (let t = 0; t < triangles; t++) {
    if (!marked[t]) continue
    splitOff(mesh, { ...worn, kinds, scale }, t, next)
    next += 3
  }
  return worn
}
