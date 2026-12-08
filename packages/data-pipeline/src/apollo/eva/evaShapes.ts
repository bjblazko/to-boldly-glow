import type { MeshPrimitive } from '../../spacecraft/glbMesh'
import { latheMesh } from '../latheMesh'
import { plateMesh, strutMesh } from '../shapes'

// Simple solids for the moonwalk's things and figures (metres): a box, a ball, a rounded limb.

export type Point = readonly [number, number, number]

export interface Look {
  texture: string
  uv: [number, number]
}

// A box round its middle, `size` along x, y and z; faces outward (plates are drawn from both sides).
export function boxMesh(middle: Point, [sx, sy, sz]: Point, look: Look): MeshPrimitive[] {
  const [x, y, z] = middle
  const c = (dx: number, dy: number, dz: number): Point => [x + (dx * sx) / 2, y + (dy * sy) / 2, z + (dz * sz) / 2]
  const faces: [Point, Point, Point, Point][] = [
    [c(1, -1, -1), c(1, 1, -1), c(1, 1, 1), c(1, -1, 1)],
    [c(-1, -1, 1), c(-1, 1, 1), c(-1, 1, -1), c(-1, -1, -1)],
    [c(-1, 1, -1), c(-1, 1, 1), c(1, 1, 1), c(1, 1, -1)],
    [c(-1, -1, 1), c(-1, -1, -1), c(1, -1, -1), c(1, -1, 1)],
    [c(-1, -1, 1), c(1, -1, 1), c(1, 1, 1), c(-1, 1, 1)],
    [c(1, -1, -1), c(-1, -1, -1), c(-1, 1, -1), c(1, 1, -1)],
  ]
  return faces.map((corners) => plateMesh(corners, look.texture, look.uv))
}

// A ball (or a squashed one: `scale` on y), its middle at `middle`.
export function ballMesh(middle: Point, radius: number, look: Look, { scaleY = 1, segments = 12 } = {}): MeshPrimitive {
  const steps = 8
  const profile = Array.from({ length: steps + 1 }, (_, i) => {
    const angle = -Math.PI / 2 + (i / steps) * Math.PI
    return [Math.max(radius * Math.cos(angle), 1e-4), radius * scaleY * Math.sin(angle)] as const
  })
  const ball = latheMesh(profile, { texture: look.texture, uv: () => look.uv, segments })
  return moved(ball, middle)
}

// Part of a ball's surface: from `from` to `to` degrees off its top, turned to face +Z only within
// `sweep` degrees round (a visor's front).
export function capMesh(middle: Point, radius: number, { from, to, sweep }: { from: number; to: number; sweep: number }, look: Look): MeshPrimitive {
  const steps = 6
  const profile = Array.from({ length: steps + 1 }, (_, i) => {
    const angle = ((to - ((to - from) * i) / steps) * Math.PI) / 180
    return [radius * Math.sin(angle), radius * Math.cos(angle)] as const
  })
  const sweepRad = (sweep * Math.PI) / 180
  const cap = latheMesh(profile, { texture: look.texture, uv: () => look.uv, segments: 10, startAngle: Math.PI / 2 - sweepRad / 2, sweep: sweepRad })
  return moved(cap, middle)
}

// A rounded limb from one joint to the next: a rod with a ball at its far end.
export function limbMesh(from: Point, to: Point, radius: number, look: Look): MeshPrimitive[] {
  return [strutMesh(from, to, { radius, texture: look.texture, uv: look.uv, sides: 8 }), ballMesh(to, radius, look, { segments: 8 })]
}

export function moved(primitive: MeshPrimitive, [x, y, z]: Point): MeshPrimitive {
  return { ...primitive, positions: Float32Array.from(primitive.positions, (value, i) => value + [x, y, z][i % 3]) }
}
