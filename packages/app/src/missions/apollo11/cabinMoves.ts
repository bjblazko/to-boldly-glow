import type { Vec3 } from '../../math/tuples'

// How a camera moves in a cabin (spec 2026-12-06's camera language, from the owner's review: the
// inside shots were too still). Held by hand, as if someone stood there: a slow sway of a fraction
// of a degree, never a jitter - sines of unrelated periods, so it does not visibly repeat, and the
// same at the same moment (scrubbing back shows the same picture). And a look round: resting on
// the instruments, turning to the window, looking about outside and back - each point held a while,
// the turns between them eased, as a curious eye moves.

export interface Sway {
  // Degrees: turned left-right, up-down and about the line of sight.
  yaw: number
  pitch: number
  roll: number
  // Metres the eye moves (in the camera's own right, up and back).
  shift: Vec3
}

const wave = (t: number, parts: [number, number, number][]) => parts.reduce((sum, [amplitude, rate, phase]) => sum + amplitude * Math.sin(t * rate + phase), 0)

// `t`: seconds (the station's tour time: the same sway at the same place).
export function handheld(t: number): Sway {
  return {
    yaw: wave(t, [[0.3, 0.61, 0.4], [0.14, 1.37, 2.1], [0.05, 3.1, 4.4]]),
    pitch: wave(t, [[0.22, 0.83, 1.7], [0.1, 1.91, 0.3], [0.04, 3.7, 2.6]]),
    roll: wave(t, [[0.2, 0.47, 3.0], [0.07, 1.13, 5.2]]),
    shift: [wave(t, [[0.008, 0.52, 0.9], [0.003, 1.6, 3.3]]), wave(t, [[0.006, 0.74, 2.2], [0.003, 1.9, 0.6]]), wave(t, [[0.004, 0.39, 5.0]])],
  }
}

// Of each stretch between two points, the share spent resting on the first.
const REST = 0.4

const unit = (v: Vec3): Vec3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1
  return [v[0] / l, v[1] / l, v[2] / l]
}

const eased = (f: number) => {
  const t = Math.min(1, Math.max(0, f))
  return t * t * (3 - 2 * t)
}

// How far the eye has leant in (0 to 1) a share `p` into a look round `count` points: as it turns
// from the first to the second (to the window), then held there; with one point, over the shot.
export function leaning(count: number, p: number): number {
  if (count < 2) return eased(p)
  return eased((Math.min(1, Math.max(0, p)) * (count - 1) - REST) / (1 - REST))
}

const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]

// How far a turn bows off the straight line between its two points, for its angle: a head turns in
// an arc, not along a ruler - and since the arc's side follows the turn's sense, looking back takes
// the other way round (spec from the owner's review 2026-12-20: there and back exactly alike read as
// a machine).
const BOW = 0.22
// A point looked at again is not looked at exactly as before: off by a little, a different way
// each time.
const AGAIN = 0.05

// Where the eye looks (a direction from it) a share `p` (0 to 1) into a look round `looks` in turn.
export function glance(eye: Vec3, looks: Vec3[], p: number): Vec3 {
  const directions = looks.map((look, i) => varied(unit([look[0] - eye[0], look[1] - eye[1], look[2] - eye[2]]), seenBefore(looks, i)))
  if (directions.length === 1) return directions[0]
  const along = Math.min(1, Math.max(0, p)) * (directions.length - 1)
  const i = Math.min(directions.length - 2, Math.floor(along))
  const f = eased((along - i - REST) / (1 - REST))
  const [a, b] = [directions[i], directions[i + 1]]
  const axis = cross(a, b)
  const bow = BOW * Math.sin(Math.PI * f)
  return unit([0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * f + axis[k] * bow) as Vec3)
}

// How many times the point was looked at before in the look round.
function seenBefore(looks: Vec3[], i: number): number {
  return looks.slice(0, i).filter((look) => look.every((v, k) => v === looks[i][k])).length
}

function varied(direction: Vec3, times: number): Vec3 {
  if (times === 0) return direction
  const side = unit(cross(direction, [0, 0, 1]).some((v) => Math.abs(v) > 1e-3) ? cross(direction, [0, 0, 1]) : cross(direction, [1, 0, 0]))
  const lift = cross(side, direction)
  const angle = times * 2.1
  return unit([0, 1, 2].map((k) => direction[k] + AGAIN * (side[k] * Math.cos(angle) + lift[k] * Math.sin(angle))) as Vec3)
}
