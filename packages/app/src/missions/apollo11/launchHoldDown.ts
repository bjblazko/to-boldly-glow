import type { ModelData } from '../../spacecraft/modelFile'
import { cornerKey, Pieces } from './launchCrane'

// The four hold-down arms on the launcher's deck held the Saturn V down by its base until its
// engines had full thrust; at the release (0.3 s after the liftoff signal, the launch vehicle report)
// each arm's hood, clamped over a post in the first stage's base, swung up and back away from it.
// NASSP's model has the arms as one rigid part ('holddown'): their hoods - the arms' ends nearest
// the rocket, on the four axes, 5 to 7.6 m out - become a part each, hinged at the hood's back and
// top across the arm. The angle APPROX.

const FLOATS = 9
// A hood's pieces (triangles joined at shared corners) lie wholly above this, within this of the
// rocket's axis, narrow across their arm; the arm's body under them reaches down to the deck.
const HOOD = { low: 10.2, in: 4.5, out: 7.8, across: 1.2 }
const PIVOT = { out: 7.0, up: 11.84 }
const SWING = (70 * Math.PI) / 180

// The arms' directions (x, z), and the hoods' ids.
const ARMS: [number, number][] = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
]
export const HOODS = ARMS.map((_, k) => `hood${k + 1}`)

type Bounds = number[]

// Which arm's hood a piece is, if any: by its bounds (x, y, z: low, high) - its middle on the arm's
// line between the rocket and the hood's back, narrow across it.
function hoodOf([xLo, xHi, yLo, , zLo, zHi]: Bounds): number {
  if (yLo < HOOD.low) return -1
  const [x, z] = [(xLo + xHi) / 2, (zLo + zHi) / 2]
  return ARMS.findIndex(([dx, dz]) => {
    const along = x * dx + z * dz
    const width = Math.abs(dx) * (zHi - zLo) + Math.abs(dz) * (xHi - xLo)
    return along > HOOD.in && along < HOOD.out && Math.abs(x * dz - z * dx) < HOOD.across / 2 && width < HOOD.across
  })
}

function take(piece: { corners: number[]; bounds: Bounds }, i: number, vertices: Float32Array): void {
  piece.corners.push(i)
  for (let c = 0; c < 3; c++) {
    piece.bounds[2 * c] = Math.min(piece.bounds[2 * c], vertices[i * FLOATS + c])
    piece.bounds[2 * c + 1] = Math.max(piece.bounds[2 * c + 1], vertices[i * FLOATS + c])
  }
}

// The hold-down part's pieces: each triangle's corner, the piece's bounds.
function holdDownPieces(model: ModelData, holdDown: number): { corners: number[]; bounds: Bounds }[] {
  const { vertices, indices } = model
  const pieces = new Pieces()
  const triangles: number[] = []
  for (let t = 0; t < indices.length; t += 3) if (vertices[indices[t] * FLOATS + 8] === holdDown) triangles.push(t)
  for (const t of triangles) pieces.join([0, 1, 2].map((k) => cornerKey(vertices, indices[t + k])))
  const byRoot = new Map<string, { corners: number[]; bounds: Bounds }>()
  for (const t of triangles) {
    const root = pieces.root(cornerKey(vertices, indices[t]))
    const piece = byRoot.get(root) ?? { corners: [], bounds: [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity] }
    for (let k = 0; k < 3; k++) take(piece, indices[t + k], vertices)
    byRoot.set(root, piece)
  }
  return [...byRoot.values()]
}

// The launcher with each hood a part of its own, hinged.
export function withHoodsHinged(model: ModelData): ModelData {
  const { description } = model
  const holdDown = description.assemblies.findIndex((a) => a.id === 'holddown')
  const first = description.assemblies.length
  const vertices = Float32Array.from(model.vertices)
  for (const { corners, bounds } of holdDownPieces(model, holdDown)) {
    const arm = hoodOf(bounds)
    if (arm >= 0) for (const i of corners) vertices[i * FLOATS + 8] = first + arm
  }
  // About the line across the arm at the hood's back and top: its end toward the rocket swings up.
  const hoods = ARMS.map(([dx, dz], k) => ({
    id: HOODS[k],
    explode: [0, 0, 0] as [number, number, number],
    hinge: { pivot: [dx * PIVOT.out, PIVOT.up, dz * PIVOT.out] as [number, number, number], axis: [-dz, 0, dx] as [number, number, number], angle: -SWING },
  }))
  return { ...model, vertices, description: { ...description, assemblies: [...description.assemblies, ...hoods] } }
}
