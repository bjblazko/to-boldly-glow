import type { Vec3 } from '../../math/tuples'
import type { Framing } from './chaseShot'

// Where a subject sits in the picture: composing a shot (the camera turned so the subject lands
// on a third, with room ahead of it) rather than centring it. Screen points run -1..1 across
// (left to right) and up (bottom to top), the picture's middle at 0 - the lens shift that keeps the
// picture clear of the tour's side panel left aside.

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (v: Vec3): Vec3 => {
  const length = Math.hypot(v[0], v[1], v[2]) || 1
  return [v[0] / length, v[1] / length, v[2] / length]
}

function basis(forward: Vec3, upHint: Vec3): { right: Vec3; up: Vec3 } {
  const right = unit(cross(forward, upHint))
  return { right, up: cross(right, forward) }
}

// Where `pointKm` shows in the framing's picture, or null behind the camera.
export function screenPoint(framing: Framing, pointKm: Vec3, aspect: number): [number, number] | null {
  const forward = unit(sub(framing.lookKm, framing.eyeKm))
  const { right, up } = basis(forward, framing.up)
  const to = sub(pointKm, framing.eyeKm)
  const depth = dot(forward, to)
  if (depth <= 0) return null
  const tan = Math.tan(framing.fov / 2)
  return [dot(right, to) / depth / (tan * aspect), dot(up, to) / depth / tan]
}

// The framing turned (from where it stands) so `subjectKm` shows at `point`.
export function composeFraming(framing: Framing, subjectKm: Vec3, point: [number, number], aspect: number): Framing {
  const toSubject = sub(subjectKm, framing.eyeKm)
  const direction = unit(toSubject)
  const tan = Math.tan(framing.fov / 2)
  const [across, upward] = [point[0] * tan * aspect, point[1] * tan]
  const length = Math.hypot(1, across, upward)
  // In the picture's axes the subject lies along forward + across right + upward up: the look is the
  // subject's direction less that offset, the axes taken from the look found so far (it settles in
  // a few rounds).
  let forward = direction
  for (let round = 0; round < 8; round++) {
    const { right, up } = basis(forward, framing.up)
    forward = unit([0, 1, 2].map((k) => direction[k] * length - right[k] * across - up[k] * upward) as Vec3)
  }
  return { ...framing, lookKm: lookAlong(framing.eyeKm, forward, Math.hypot(...toSubject)) }
}

function lookAlong(eye: Vec3, forward: Vec3, distance = 1): Vec3 {
  return [eye[0] + forward[0] * distance, eye[1] + forward[1] * distance, eye[2] + forward[2] * distance]
}
