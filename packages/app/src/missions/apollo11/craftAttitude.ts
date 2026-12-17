import { mat4, quat, vec3 } from 'gl-matrix'
import type { Vec3 } from '../../math/tuples'

// Which way Columbia and Eagle point (their models' +Y: Columbia's nose, Eagle's roof), as a
// rotation from the model's frame to the scene's (ecliptic). The burns as flown: TLI and TEI
// forward, LOI and DOI braking (the engine forward), Eagle's descent engine-first until it pitches
// up near the ground, upright on it, the ascent climbing off upward and tipping forward. Between
// burns the attitudes are plausible, not documented (APPROX): held still against the stars, the
// long axis across the ecliptic (the passive thermal control attitude). Eagle on its way up to
// Columbia points its front at it (its windows and rendezvous radar: the crew tracked Columbia so),
// its roof away from the Moon; at the stationkeeping it turns its roof to Columbia for the docking
// (craftTurns.ts). Changes of attitude take two minutes.

const T = (hours: number, minutes: number, seconds = 0) => hours * 3600 + minutes * 60 + seconds
const TURN_SECONDS = 120
const NORTH: Vec3 = [0, 0, 1]

export interface Kinematics {
  get: number
  // Relative to the body flown round (Earth, or the Moon there), km/s; and straight up from it.
  velocity: Vec3
  up: Vec3
  // Toward the other craft, when both fly apart.
  toOther: Vec3 | null
  altitudeKm?: number
  // The craft's velocity and up at another mission time (to hold a burn's attitude after it).
  motionAt?: (get: number) => { velocity: Vec3; up: Vec3 } | null
  // Where Eagle's front (its window, its ladder) faced as it came down and stood: west.
  heading?: Vec3
  // On the climb from the pad: its axis (pitched over from straight up toward the flight's way) and
  // the side its tower faced on the pad (north), turned by the roll program (launchAttitude.ts).
  launch?: { axis: Vec3; front: Vec3 }
}

type Rule = (k: Kinematics) => quat

const unit = (v: ArrayLike<number>): vec3 => vec3.normalize(vec3.create(), v as vec3)

// The rotation whose +Y is `axis`, its +Z as near `toward` as can be.
function pointing(axis: ArrayLike<number>, toward: ArrayLike<number>): quat {
  const y = unit(axis)
  let x = vec3.cross(vec3.create(), y, toward as vec3)
  if (vec3.length(x) < 1e-6) x = vec3.cross(vec3.create(), y, Math.abs(y[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0])
  vec3.normalize(x, x)
  const z = vec3.cross(vec3.create(), x, y)
  const m = mat4.fromValues(x[0], x[1], x[2], 0, y[0], y[1], y[2], 0, z[0], z[1], z[2], 0, 0, 0, 0, 1)
  return quat.normalize(quat.create(), mat4.getRotation(quat.create(), m))
}

// In orbit: along its way (forward) or against it (backward, the engine forward), its underside
// to the ground - turning with the orbit, so the ground below stays put in a sped-up picture.
const forward: Rule = (k) => pointing(k.velocity, k.up)
const backward: Rule = (k) => pointing(vec3.negate(vec3.create(), k.velocity), k.up)
// On the coasts: held still against the stars in the attitude a burn ended in (the thermal-control
// roll left out: sped up it would be a spin).
const holding = (get: number, sign: 1 | -1): Rule => (k) => {
  const then = k.motionAt?.(get) ?? { velocity: k.velocity, up: NORTH }
  const v = then.velocity
  // Rolled as it was then (as `forward` turns it), so taking up the hold turns nothing.
  return pointing([v[0] * sign, v[1] * sign, v[2] * sign], then.up)
}

// Columbia: (from GET, rule). Every turn falls in the cut between two stations, out of sight:
// forward in Earth orbit through TLI, held after it to the Moon; against its way in lunar orbit
// (from LOI on, the engine forward); forward for TEI, held after it; forward for entry.
// From the pad to orbit insertion the stack's own attitude (launchAttitude.ts) - then along its way.
const climbing_: Rule = (k) => (k.launch ? pointing(k.launch.axis, k.launch.front) : forward(k))
const COLUMBIA: [number, Rule][] = [
  [-Infinity, climbing_],
  [T(0, 11, 49.33), forward],
  [T(2, 51), holding(T(2, 50, 3), 1)],
  [T(75, 41, 30), backward],
  [T(135, 13), forward],
  [T(135, 27), holding(T(135, 26, 14), 1)],
  [T(194, 41), forward],
]

const blend = (t: number) => t * t * (3 - 2 * t)

function attitude(rules: [number, Rule][], k: Kinematics): mat4 {
  const i = rules.reduce((found, [from], index) => (k.get >= from ? index : found), 0)
  let q = rules[i][1](k)
  const into = (k.get - rules[i][0]) / TURN_SECONDS
  if (i > 0 && into < 1) q = quat.slerp(quat.create(), rules[i - 1][1](k), q, blend(Math.max(0, into)))
  return mat4.fromQuat(mat4.create(), q)
}

export function columbiaAttitude(k: Kinematics): mat4 {
  return attitude(COLUMBIA, k)
}

// Eagle: engine-first while braking high up, rising to upright below about 2.5 km; upright on the
// ground; climbing, tipping toward its way along; then its roof to Columbia.
// Rising to upright, its front turns from along its way to the heading it lands on: low down,
// where it hovers and drifts, no longer after its way (which swings round as it slows to nothing:
// Armstrong moved Eagle sideways, without turning it).
const descending: Rule = (k) => {
  const w = blend(Math.min(1, Math.max(0, (2.5 - (k.altitudeKm ?? 100)) / 2.4)))
  const braking = vec3.negate(vec3.create(), unit(k.velocity))
  const front = k.heading ? vec3.lerp(vec3.create(), unit(k.velocity), k.heading, w) : k.velocity
  return pointing(vec3.lerp(vec3.create(), braking, k.up, w), front)
}
const upright: Rule = (k) => pointing(k.up, k.heading ?? k.velocity)
// Its front kept to the heading it stood on while it rises straight up (its way then points up, and
// swings round as it gathers speed), turning to its way as it tips over to fly along it - west, as
// it had come down.
const climbing: Rule = (k) => {
  const w = 0.85 * blend(Math.min(1, Math.max(0, (k.get - T(124, 22, 10)) / 60)))
  const front = k.heading ? vec3.lerp(vec3.create(), k.heading, unit(k.velocity), w) : k.velocity
  return pointing(vec3.lerp(vec3.create(), k.up, unit(k.velocity), w), front)
}
// Its front (+Z) at Columbia, its roof square to that in the orbit's plane: away from the Moon
// while Columbia is ahead, turning on smoothly as Columbia comes overhead (it was right above at
// the end of the terminal phase).
const toColumbia: Rule = (k) => {
  const front = unit(k.toOther ?? k.velocity)
  const across = vec3.cross(vec3.create(), k.up, k.velocity)
  const roof = vec3.cross(vec3.create(), front, across)
  return pointing(vec3.length(roof) > 1e-9 ? roof : k.up, front)
}

const EAGLE: [number, Rule][] = [
  [0, descending],
  [T(102, 45, 40), upright],
  [T(124, 22, 0.79), climbing],
  [T(124, 40), toColumbia],
]

export function eagleAttitude(k: Kinematics): mat4 {
  return attitude(EAGLE, k)
}
