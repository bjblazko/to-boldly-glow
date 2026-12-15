import { mat4 } from 'gl-matrix'
import type { Vec3 } from '../../math/tuples'

// The reaction control thrusters, drawn for the look (not flown): when a craft starts a move or a
// turn of the choreography the nozzles that push it that way fire, and as it stops the ones that
// push it back - short puffs at either end, nothing while it coasts.
// Where they are (m, the models' frames, +Y up their axes): Columbia's four quads round the service
// module, 45 degrees off its axes, each with a nozzle up, one down and two across (our model draws
// the up and down ones, csmProfile.ts's RCS_QUAD); Eagle's four at the corners of the ascent stage
// (NASSP's mesh: 1.69 m out on both axes, 4.64 m up as ours stands), each with one up, one down and
// two out.

export type RcsCraft = 'csm' | 'lm'
export interface Nozzle {
  at: Vec3
  // The way its exhaust leaves (unit).
  way: Vec3
}

const CSM_QUAD_OUT = 2.11
const CSM_QUAD_Y = 5.74
const CSM_NOZZLE_Y = 0.57
const LM_QUAD_OUT = 1.69
const LM_QUAD_Y = 4.64
const LM_NOZZLE_OUT = 0.25
const LM_NOZZLE_Y = 0.36

function csmQuad(index: number): Nozzle[] {
  const angle = Math.PI / 4 + (index * Math.PI) / 2
  const [c, s] = [Math.cos(angle), Math.sin(angle)]
  const middle: Vec3 = [CSM_QUAD_OUT * c, CSM_QUAD_Y, CSM_QUAD_OUT * s]
  const across: Vec3 = [-s, 0, c]
  return [
    { at: [middle[0], CSM_QUAD_Y + CSM_NOZZLE_Y, middle[2]], way: [0, 1, 0] },
    { at: [middle[0], CSM_QUAD_Y - CSM_NOZZLE_Y, middle[2]], way: [0, -1, 0] },
    { at: middle, way: across },
    { at: middle, way: [-across[0], 0, -across[2]] },
  ]
}

function lmQuad([sx, sz]: [number, number]): Nozzle[] {
  const [x, z] = [sx * LM_QUAD_OUT, sz * LM_QUAD_OUT]
  return [
    { at: [x, LM_QUAD_Y + LM_NOZZLE_Y, z], way: [0, 1, 0] },
    { at: [x, LM_QUAD_Y - LM_NOZZLE_Y, z], way: [0, -1, 0] },
    { at: [x + sx * LM_NOZZLE_OUT, LM_QUAD_Y, z], way: [sx, 0, 0] },
    { at: [x, LM_QUAD_Y, z + sz * LM_NOZZLE_OUT], way: [0, 0, sz] },
  ]
}

export const RCS_NOZZLES: Record<RcsCraft, Nozzle[]> = {
  csm: [0, 1, 2, 3].flatMap(csmQuad),
  lm: ([[1, 1], [-1, 1], [-1, -1], [1, -1]] as [number, number][]).flatMap(lmQuad),
}
// What each turns about (m): about the middle of the craft.
const CENTRES: Record<RcsCraft, Vec3> = { csm: [0, 5, 0], lm: [0, 3.5, 0] }

const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const length = (v: Vec3) => Math.hypot(v[0], v[1], v[2])

export interface Push {
  // The way the craft is pushed and twisted (unit vectors in its own frame; zero: not).
  force: Vec3
  torque: Vec3
}

// The nozzles that push the craft that way: along the force (exhaust the other way), and those
// whose kick twists it most about the torque's axis.
export function firing(craft: RcsCraft, push: Push): Nozzle[] {
  const nozzles = RCS_NOZZLES[craft]
  const along = (n: Nozzle) => (length(push.force) > 0 ? -dot(n.way, push.force) : 0)
  const twists = nozzles.map((n) => {
    const arm: Vec3 = [n.at[0] - CENTRES[craft][0], n.at[1] - CENTRES[craft][1], n.at[2] - CENTRES[craft][2]]
    return length(push.torque) > 0 ? dot(cross(arm, [-n.way[0], -n.way[1], -n.way[2]]), push.torque) : 0
  })
  const most = Math.max(...twists)
  return nozzles.filter((n, i) => along(n) > 0.7 || (most > 0 && twists[i] > 0.5 * most))
}

// --- Telling a push from the choreography ---------------------------------------------------------

// A craft's place and turn relative to what it moves against (model to that frame), at a GET.
export type Relative = (get: number) => mat4 | null

const H = 1
// How far round a moment its moves are looked at (s), and in what steps: a push fires where the
// craft speeds up or slows down at least half as hard as anywhere near.
const WINDOW = 300
const STEP = 10
const LEAST_ACCELERATION = 1e-6
const LEAST_TURNING = 1e-8

const translation = (m: mat4): Vec3 => [m[12], m[13], m[14]]
// A world vector in the frame's own axes (rotations: transposed).
const own = (m: mat4, v: Vec3): Vec3 => [0, 1, 2].map((k) => m[k * 4] * v[0] + m[k * 4 + 1] * v[1] + m[k * 4 + 2] * v[2]) as Vec3

// The turning rate (rad/s, the frame's world axes) between two moments `span` apart.
function spin(a: mat4, b: mat4, span: number): Vec3 {
  const m = mat4.multiply(mat4.create(), b, mat4.transpose(mat4.create(), a))
  return [(m[6] - m[9]) / 2 / span, (m[8] - m[2]) / 2 / span, (m[1] - m[4]) / 2 / span]
}

// How hard it speeds up and turns faster (own frame) at a GET; null where it is not placed.
function change(relative: Relative, get: number): { linear: Vec3; angular: Vec3 } | null {
  const [m2, m1, m0, p1, p2] = [-2 * H, -H, 0, H, 2 * H].map((d) => relative(get + d))
  if (!m2 || !m1 || !m0 || !p1 || !p2) return null
  const [a, b, c] = [translation(m1), translation(m0), translation(p1)]
  const linear = [0, 1, 2].map((k) => (a[k] - 2 * b[k] + c[k]) / (H * H)) as Vec3
  const [before, after] = [spin(m2, m0, 2 * H), spin(m0, p2, 2 * H)]
  const angular = [0, 1, 2].map((k) => (after[k] - before[k]) / (2 * H)) as Vec3
  return { linear: own(m0, linear), angular: own(m0, angular) }
}

const unit = (v: Vec3): Vec3 => [v[0] / length(v), v[1] / length(v), v[2] / length(v)]
const NONE: Vec3 = [0, 0, 0]

export function pushAt(relative: Relative, get: number): Push {
  const here = change(relative, get)
  if (!here) return { force: NONE, torque: NONE }
  let [linear, angular] = [0, 0]
  for (let s = -WINDOW; s <= WINDOW; s += STEP) {
    const near = change(relative, get + s)
    if (near) [linear, angular] = [Math.max(linear, length(near.linear)), Math.max(angular, length(near.angular))]
  }
  const fires = (v: Vec3, most: number, least: number) => length(v) > least && length(v) >= 0.5 * most
  return { force: fires(here.linear, linear, LEAST_ACCELERATION) ? unit(here.linear) : NONE, torque: fires(here.angular, angular, LEAST_TURNING) ? unit(here.angular) : NONE }
}
