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

// The part of the picture the viewer sees (beside the tour's panel, above its bar), in the
// picture's own -1..1 before the lens shift that centres it: its middle and half its size.
export interface Visible {
  centre: [number, number]
  half: [number, number]
}
export const WHOLE_PICTURE: Visible = { centre: [0, 0], half: [1, 1] }
// Of half that part, what a craft kept whole may fill (the rest a margin).
const FILL = 0.9

// A shot's screen point (-1..1 of the part seen) in the picture; with `extent` (half the craft's
// size there, across and up) no nearer the part's edge than that.
export function inVisible(point: [number, number], visible: Visible, extent: [number, number] = [0, 0]): [number, number] {
  const offset = (k: 0 | 1) => {
    const room = Math.max(0, visible.half[k] * FILL - extent[k])
    return Math.min(room, Math.max(-room, point[k] * visible.half[k]))
  }
  return [visible.centre[0] + offset(0), visible.centre[1] + offset(1)]
}

// The framing backed off from `subjectKm` until a craft `radiusM` round fits the part seen, and
// how much of it (half, across and up) the craft then fills.
export function keptWhole(framing: Framing, { subjectKm, radiusM }: { subjectKm: Vec3; radiusM: number }, visible: Visible, aspect: number): { framing: Framing; extent: [number, number] } {
  const away = sub(framing.eyeKm, subjectKm)
  const distanceM = Math.hypot(...away) * 1000
  const tan = Math.tan(framing.fov / 2)
  const up = radiusM / distanceM / tan
  const need = Math.max(1, up / aspect / (visible.half[0] * FILL), up / (visible.half[1] * FILL))
  if (need === 1) return { framing, extent: [up / aspect, up] }
  const eyeKm: Vec3 = [subjectKm[0] + away[0] * need, subjectKm[1] + away[1] * need, subjectKm[2] + away[2] * need]
  const shift = sub(eyeKm, framing.eyeKm)
  const lookKm: Vec3 = [framing.lookKm[0] + shift[0], framing.lookKm[1] + shift[1], framing.lookKm[2] + shift[2]]
  return { framing: { ...framing, eyeKm, lookKm }, extent: [up / need / aspect, up / need] }
}
