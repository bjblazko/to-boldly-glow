import type { FigurePose, Limb } from './evaSkeleton'
import type { Act } from './evaTimeline'

// What the moonwalkers' bodies do at their work (evaTimeline.ts's acts), from the films and the
// photographs: the pressurized suit let them bend little at the waist, so they leaned and bent
// the knees to reach down; looking round, they turned the whole body (the helmet turned with it).
// Each act moves a standing pose (evaMotion.ts) over its seconds `t`; angles in radians, APPROX.

const TAU = Math.PI * 2
const wave = (t: number, period: number, offset = 0) => Math.sin(TAU * (t / period + offset))
const smooth = (x: number) => {
  const s = Math.min(1, Math.max(0, x))
  return s * s * (3 - 2 * s)
}
const limb = (flex: number, spread: number, bend: number, toe = 0): Limb => ({ flex, spread, bend, toe })
const both = (l: Limb): [Limb, Limb] => [l, l]

type Shape = (t: number, pose: FigurePose) => FigurePose

// Taking pictures: the camera on the chest's bracket, both hands at it, turning a little between
// pictures as for a panorama.
function photo(t: number, pose: FigurePose): FigurePose {
  const step = Math.floor(t / 5)
  const aim = (k: number) => ((((k % 5) + 5) % 5) - 2) * 0.16
  const turn = aim(step - 1) + (aim(step) - aim(step - 1)) * smooth((t % 5) / 1.2)
  return { ...pose, lean: 0.08, turn, arms: both(limb(0.95, 0.06, 1.85)) }
}

// Now and then a single movement, then still: 0 most of the time, rising to 1 and back over `takes`
// seconds once every `every` seconds (a pressurized suit moved little and slowly, not on and on).
function now(t: number, every: number, takes: number, offset = 0): number {
  const x = ((t + offset) % every) / takes
  return x < 1 ? Math.sin(Math.PI * x) ** 2 : 0
}

// Scooping a sample on its long handle: bending at the knees, leaning, a stroke along the ground
// now and then.
function scoop(t: number, pose: FigurePose): FigurePose {
  const stroke = now(t, 6, 2.4)
  return { ...pose, lean: 0.24 + 0.08 * stroke, legs: both(limb(0.02, 0.12, 0.4 + 0.1 * stroke)), arms: both(limb(0.6 + 0.18 * stroke, 0.08, 0.5)) }
}

// Pushing a staff into the ground, both hands on it at the chest, his weight on it now and then.
function plant(t: number, pose: FigurePose): FigurePose {
  const push = now(t, 4, 1.8)
  return { ...pose, lean: 0.12 + 0.08 * push, legs: both(limb(0.02, 0.1, 0.22 + 0.16 * push)), arms: [limb(0.95, 0.1, 1.05 - 0.15 * push), limb(0.85, 0.1, 1.1 - 0.15 * push)] }
}

// Pulling the flag's crossbar out, the foil unrolled: one hand at the staff, the other drawing out
// slowly, then held.
function extend(t: number, pose: FigurePose): FigurePose {
  const out = smooth((t - 1) / 6)
  return { ...pose, lean: 0.08, arms: [limb(0.95, 0.12, 1.0), limb(1.0 - 0.15 * out, 0.2 + 0.45 * out, 0.9 - 0.4 * out)] }
}

// Reaching into the equipment bay, now and then pulling at something.
function reach(t: number, pose: FigurePose): FigurePose {
  const pull = now(t, 5, 2)
  return { ...pose, lean: 0.1, arms: [limb(1.05 - 0.08 * pull, 0.14, 0.7 + 0.15 * pull), limb(1.1, 0.14, 0.65)] }
}

// Bent over an experiment, levelling it and looking at its bubble.
function level(t: number, pose: FigurePose): FigurePose {
  const nudge = now(t, 5, 1.5, 2)
  return { ...pose, lean: 0.36, turn: 0.08 * Math.sin((2 * Math.PI * t) / 17), legs: both(limb(0.05, 0.14, 0.5)), arms: both(limb(0.6 + 0.06 * nudge, 0.1, 0.45)) }
}

// Driving a core tube in: the hammer lifted to the head slowly, brought down fast, a pause, the
// other hand at the tube.
function hammer(t: number, pose: FigurePose): FigurePose {
  const u = (t % 2.2) / 2.2
  const flex = u < 0.55 ? 0.75 + 0.85 * smooth(u / 0.55) : u < 0.68 ? 1.6 - 0.85 * ((u - 0.55) / 0.13) : 0.75
  return { ...pose, lean: 0.2, legs: both(limb(0.03, 0.12, 0.28)), arms: [limb(0.6, 0.1, 0.5), limb(flex, 0.16, 1.0)] }
}

// Looking round: the whole body turned to look somewhere, held there a while, then on.
const LOOKS = [0, 0.38, 0.12, -0.32, -0.08]
function look(t: number, pose: FigurePose): FigurePose {
  const step = Math.floor(t / 6)
  const at = (k: number) => LOOKS[((k % LOOKS.length) + LOOKS.length) % LOOKS.length]
  return { ...pose, turn: at(step - 1) + (at(step) - at(step - 1)) * smooth((t % 6) / 2.2) }
}

// Kicking the dust up with a toe, now and then.
function kick(t: number, pose: FigurePose): FigurePose {
  const swing = now(t, 4, 1.4)
  return { ...pose, lean: 0.14, legs: [pose.legs[0], limb(0.08 + 0.35 * swing, 0.08, 0.2 + 0.15 * swing, 0.3 * swing)] }
}

// Looking down at the ground and the boots' prints.
function inspect(t: number, pose: FigurePose): FigurePose {
  return { ...pose, lean: 0.32, turn: 0.2 * wave(t, 12), legs: both(limb(0.03, 0.09, 0.3)), arms: both(limb(0.35, 0.2, 0.6)) }
}

const SHAPES: Record<Act, Shape> = { photo, scoop, plant, extend, reach, level, hammer, look, kick, inspect }

const mixLimb = (a: Limb, b: Limb, f: number): Limb => ({ flex: a.flex + (b.flex - a.flex) * f, spread: a.spread + (b.spread - a.spread) * f, bend: a.bend + (b.bend - a.bend) * f, toe: (a.toe ?? 0) + ((b.toe ?? 0) - (a.toe ?? 0)) * f })

export function mixPose(a: FigurePose, b: FigurePose, f: number): FigurePose {
  const n = (x: number, y: number) => x + (y - x) * f
  return {
    lift: n(a.lift, b.lift),
    lean: n(a.lean, b.lean),
    sway: n(a.sway, b.sway),
    turn: n(a.turn, b.turn),
    legs: [mixLimb(a.legs[0], b.legs[0], f), mixLimb(a.legs[1], b.legs[1], f)],
    arms: [mixLimb(a.arms[0], b.arms[0], f), mixLimb(a.arms[1], b.arms[1], f)],
  }
}

// A standing pose at its work: gone into over its first second and a half, and out of over its last (`left`:
// seconds until it ends).
export function acting(pose: FigurePose, act: { what: Act; since: number; left?: number }): FigurePose {
  const into = Math.min(smooth(act.since / 1.6), smooth((act.left ?? Infinity) / 1.6))
  return mixPose(pose, SHAPES[act.what](act.since, pose), into)
}
