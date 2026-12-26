import { mat4, vec3 } from 'gl-matrix'
import { actorMatrix, STACK_BASE_Y, type ActorPose } from '../../learn/apolloRoute/closeupChoreography'
import type { Vec3 } from '../../math/tuples'
import type { Plume } from './enginePlume'
import { RING_JETTISON, S_IC_SEPARATION, S_II_SEPARATION } from './launchCast'

// The staging's fireworks, as the onboard films show them: at each separation the explosive cord
// round the joint flashes all round, sparks and burning bits spray out and fall back behind the
// accelerating stack, the cut edges glow and cool; the small solid motors fire - the first stage's
// eight retro-rockets braking it, the second stage's eight ullage motors settling its fuel before its
// J-2s light, the second stage's four retros, the third stage's two ullage motors (the launch vehicle
// report's times; their places on our model, speeds and sizes APPROX). Drawn as the engines' plumes
// are (enginePlume.ts): sparks as short streaks, the flash and the glow as soft spots. In Columbia's
// frame, the dropped stages' on their falling models (launchCast.ts).

const TAU = Math.PI * 2
const RADIUS = { stage: 5.03, upper: 3.3 }
// The joints on the Saturn V's model (m over its base): the first stage's top, the ring's top, the
// third stage's aft skirt (the second stage takes the interstage under it along).
const JOINT_Y = { sic: 42.06, ring: 47.04, sivb: 69.76 }

interface Separation {
  at: number
  y: number
  radius: number
  // How fast the stack pulls away from what it lets go (m/s²): the sparks fall back at it.
  pull: number
  // Which falling piece's edge glows (its model's parts shown).
  piece: string
}

const SEPARATIONS: Separation[] = [
  { at: S_IC_SEPARATION, y: JOINT_Y.sic, radius: RADIUS.stage, pull: 4, piece: 'sic' },
  { at: RING_JETTISON, y: JOINT_Y.ring, radius: RADIUS.stage, pull: 7.3, piece: 'siiRing' },
  { at: S_II_SEPARATION, y: JOINT_Y.sivb, radius: RADIUS.upper, pull: 2, piece: 'sii' },
]

// A solid motor: when it burns, where its nozzles are (model m: height, out from the axis, the first
// one's angle), how many round, which way it fires (out, along: +1 forward), on the stack or a piece.
interface Motor {
  from: number
  to: number
  y: number
  out: number
  count: number
  first: number
  fires: [number, number]
  on: string
  size: { radius: number; length: number }
}

const MOTORS: Motor[] = [
  // The S-IC's retros in its four engine fairings, two each, firing forward and out.
  { from: S_IC_SEPARATION, to: S_IC_SEPARATION + 0.66, y: 4, out: 6.2, count: 8, first: TAU / 16, fires: [0.35, 1], on: 'sic', size: { radius: 0.35, length: 26 } },
  // The S-II's ullage motors on its aft interstage, firing aft.
  { from: S_IC_SEPARATION - 0.6, to: S_IC_SEPARATION + 3.7, y: 43.6, out: 5.25, count: 8, first: 0, fires: [0.12, -1], on: 'stack', size: { radius: 0.25, length: 14 } },
  // The S-II's retros in the third stage's aft interstage it takes along, firing forward.
  { from: S_II_SEPARATION, to: S_II_SEPARATION + 1.5, y: 68.2, out: 4.4, count: 4, first: TAU / 8, fires: [0.3, 1], on: 'sii', size: { radius: 0.3, length: 18 } },
  // The S-IVB's two ullage motors on its aft skirt, firing aft.
  { from: S_II_SEPARATION - 0.1, to: S_II_SEPARATION + 3.8, y: 70.6, out: 3.55, count: 2, first: TAU / 4, fires: [0.1, -1], on: 'stack', size: { radius: 0.2, length: 10 } },
]

const SOLID_FIRE: Vec3 = [1, 0.75, 0.45]
const FLASH: Vec3 = [1, 0.92, 0.75]
const SPARK: Vec3 = [1, 0.62, 0.25]
const GLOW: Vec3 = [1, 0.32, 0.08]

const random = (seed: number) => {
  let s = seed * 9301 + 49297
  return () => {
    s = (s * 9301 + 49297) % 233280
    return s / 233280
  }
}

// The stack's own model frame in Columbia's: its base 91.5 m below.
const STACK: mat4 = mat4.fromTranslation(mat4.create(), [0, STACK_BASE_Y, 0])

const around = (angle: number, out: number, y: number): Vec3 => [Math.cos(angle) * out, y, Math.sin(angle) * out]

function place(frame: mat4, point: Vec3): Vec3 {
  const p = vec3.transformMat4(vec3.create(), point, frame)
  return [p[0], p[1], p[2]]
}

function turn(frame: mat4, way: Vec3): Vec3 {
  const p = vec3.transformMat4(vec3.create(), way, frame)
  const o = vec3.transformMat4(vec3.create(), [0, 0, 0], frame)
  const d = vec3.normalize(vec3.create(), vec3.sub(p, p, o))
  return [d[0], d[1], d[2]]
}

const shows = (actor: ActorPose, part: string) => actor.visibility?.[part] === 1

// The model frame of what a motor or an edge sits on, in Columbia's.
function frameOf(on: string, dropped: readonly ActorPose[]): mat4 | null {
  if (on === 'stack') return STACK
  const piece = dropped.find((actor) => shows(actor, on) && !shows(actor, 'sivb'))
  return piece ? actorMatrix(piece) : null
}

function motorPlumes(motor: Motor, get: number, dropped: readonly ActorPose[], columbia: mat4): Plume[] {
  if (get < motor.from || get > motor.to) return []
  const at = frameOf(motor.on, dropped)
  if (!at) return []
  const frame = mat4.multiply(mat4.create(), columbia, at)
  const strength = 2.5 * Math.min(1, (get - motor.from) / 0.1, (motor.to - get) / 0.15)
  return Array.from({ length: motor.count }, (_, i) => {
    const angle = motor.first + (TAU * i) / motor.count
    const exit = place(frame, around(angle, motor.out, motor.y))
    const way = turn(frame, [Math.cos(angle) * motor.fires[0], motor.fires[1], Math.sin(angle) * motor.fires[0]])
    return { exit, way, radius: motor.size.radius, length: motor.size.length, color: SOLID_FIRE, strength }
  })
}

// The flash all round the joint: bright for a tenth of a second, gone in half a second.
function flash(s: Separation, t: number, columbia: mat4): Plume[] {
  if (t < 0 || t > 0.6) return []
  const frame = mat4.multiply(mat4.create(), columbia, STACK)
  const strength = 7 * Math.exp(-t / 0.09)
  return Array.from({ length: 14 }, (_, i) => ({ exit: place(frame, around((TAU * i) / 14, s.radius + 0.2, s.y)), way: turn(frame, [0, -1, 0]), radius: 1.1, length: 0.1, color: FLASH, strength }))
}

// Sparks: thrown out from the joint at 10 to 45 m/s, falling back behind the stack as it pulls away,
// burning out within two seconds; each a short streak along its way.
function sparks(s: Separation, t: number, columbia: mat4): Plume[] {
  if (t < 0 || t > 2.2) return []
  const frame = mat4.multiply(mat4.create(), columbia, STACK)
  return Array.from({ length: 30 }, (_, i): Plume | null => {
    const r = random(i + Math.round(s.at))
    const [angle, speed, along, life] = [r() * TAU, 10 + r() * 35, (r() - 0.5) * 12, 0.9 + r() * 1.3]
    if (t > life) return null
    const out = s.radius + speed * t
    const y = s.y + along * t - 0.5 * s.pull * t * t
    const velocity: Vec3 = [Math.cos(angle) * speed, along - s.pull * t, Math.sin(angle) * speed]
    const fading = Math.pow(1 - t / life, 1.5)
    return { exit: place(frame, around(angle, out, y)), way: turn(frame, velocity), radius: 0.09, length: 0.06 * Math.hypot(...velocity), color: SPARK, strength: 3 * fading }
  }).filter((p): p is Plume => p !== null)
}

// The cut edges glowing as they cool, on the stack and on the piece let go: for some seconds.
function glow(s: Separation, t: number, dropped: readonly ActorPose[], columbia: mat4): Plume[] {
  if (t < 0 || t > 6) return []
  const strength = 0.9 * Math.exp(-t / 1.6)
  const edges = [STACK, frameOf(s.piece, dropped)].filter((f): f is mat4 => f !== null)
  return edges.flatMap((on) => {
    const frame = mat4.multiply(mat4.create(), columbia, on)
    return Array.from({ length: 12 }, (_, i) => ({ exit: place(frame, around((TAU * (i + 0.5)) / 12, s.radius, s.y)), way: turn(frame, [0, -1, 0]), radius: 0.45, length: 0.1, color: GLOW, strength }))
  })
}

// Everything the staging throws out at a mission time, in camera-relative metres; `columbia`:
// Columbia's frame there.
export function stagingPlumes(get: number, dropped: readonly ActorPose[], columbia: mat4): Plume[] {
  const motors = MOTORS.flatMap((motor) => motorPlumes(motor, get, dropped, columbia))
  const separations = SEPARATIONS.flatMap((s) => [...flash(s, get - s.at, columbia), ...sparks(s, get - s.at, columbia), ...glow(s, get - s.at, dropped, columbia)])
  return [...motors, ...separations]
}
