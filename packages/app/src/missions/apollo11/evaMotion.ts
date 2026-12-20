import type { FigurePose, Limb } from './evaSkeleton'
import type { CrewState } from './evaTimeline'

// How Armstrong and Aldrin move (evaSkeleton.ts puts the bones there), from the films of the
// moonwalk: in a sixth of the weight, the stiff pressurized suit and the backpack's mass behind
// them, they leaned forward and went in a lope - pushing off with both legs a little apart in time,
// both feet off the ground between steps, the knees bent, the arms held forward and hardly swung;
// standing, they leaned a little forward too and were never quite still (breathing, a weight
// shifted, a hand moved). On the ladder they went down hand under hand, a rung at a time. Every
// figure APPROX: angles in radians, lengths in metres.

// A full stride (two steps, one each foot): the boot prints' spacing (evaTimeline.ts) twice over,
// so a foot is down where its print is.
const STRIDE = 1.5
const RUNG = 0.25
const TAU = Math.PI * 2

const mixLimb = (a: Limb, b: Limb, f: number): Limb => ({ flex: a.flex + (b.flex - a.flex) * f, spread: a.spread + (b.spread - a.spread) * f, bend: a.bend + (b.bend - a.bend) * f, toe: (a.toe ?? 0) + ((b.toe ?? 0) - (a.toe ?? 0)) * f })

function mix(a: FigurePose, b: FigurePose, f: number): FigurePose {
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

// Standing: breathing, the weight shifting slowly from foot to foot, the hands now and then moved;
// each of the two at his own pace (`who`).
function standing(time: number, who: number): FigurePose {
  const breath = Math.sin((TAU * time) / (4.2 + who * 0.7))
  const shift = Math.sin((TAU * time) / (9 + who * 2.3) + who * 2)
  const hands = Math.sin((TAU * time) / (6.1 + who * 1.3) + who) * 0.06
  const leg = (side: number): Limb => ({ flex: 0.02, spread: 0.07 + shift * 0.02 * side, bend: 0.14 - shift * 0.05 * side })
  const arm = (side: number): Limb => ({ flex: 0.2 + hands * side, spread: 0.24, bend: 0.55 + breath * 0.03 + hands })
  return { lift: 0, lean: 0.09 + breath * 0.01, sway: shift * 0.025, turn: 0, legs: [leg(1), leg(-1)], arms: [arm(1), arm(-1)] }
}

// One leg in the lope at its phase (0 to 1: forward swing, then the push back on the ground).
function lopingLeg(phase: number): Limb {
  const swing = Math.sin(TAU * phase)
  const forward = Math.max(0, Math.cos(TAU * phase))
  return { flex: 0.4 * swing + 0.05, spread: 0.08, bend: 0.22 + 0.62 * Math.pow(forward, 1.4), toe: 0.35 * Math.max(0, -swing) * forward }
}

// The lope at a phase of the stride.
function loping(phase: number): FigurePose {
  // Both feet off the ground in the middle of each step.
  const lift = 0.07 * Math.max(0, Math.sin(TAU * 2 * phase - 0.6))
  const arm = (offset: number): Limb => ({ flex: 0.32 + 0.1 * Math.sin(TAU * (phase + offset)), spread: 0.22, bend: 0.75 })
  return {
    lift,
    lean: 0.22,
    sway: 0.05 * Math.sin(TAU * phase),
    turn: 0.06 * Math.sin(TAU * phase),
    legs: [lopingLeg(phase), lopingLeg(phase + 0.5)],
    arms: [arm(0.5), arm(0)],
  }
}

// Down (or up) the ladder, facing it: the hands one over the other on its rails, the feet a rung
// apart, each rung `RUNG` lower.
function climbing(height: number): FigurePose {
  const phase = height / (2 * RUNG)
  const leg = (offset: number): Limb => {
    const up = 0.5 + 0.5 * Math.sin(TAU * (phase + offset))
    return { flex: 0.15 + 0.85 * up, spread: 0.1, bend: 0.25 + 1.5 * up }
  }
  const arm = (offset: number): Limb => ({ flex: 2.55 + 0.22 * Math.sin(TAU * (phase + offset)), spread: 0.18, bend: 0.55 })
  return { lift: 0, lean: 0.14, sway: 0.03 * Math.sin(TAU * phase), turn: 0, legs: [leg(0), leg(0.5)], arms: [arm(0.5), arm(0)] }
}

// Holding something before him (the TV camera, the flag, the experiments' packages).
const CARRYING: Limb = { flex: 0.75, spread: 0.08, bend: 0.85 }
// Aldrin's salute by the flag: the right hand up at the helmet's side.
const SALUTING: Limb = { flex: 1.25, spread: 0.85, bend: 1.95 }

// The pose of one of the two (`who`: 0 Armstrong, 1 Aldrin) at a moment.
export function figurePose(state: CrewState, time: number, who: number): FigurePose {
  if ('ladder' in state && state.pose === 'climb') return climbing(state.ladder)
  const still = standing(time, who)
  const pose = state.gait ? mix(still, loping(state.gait.travelled / STRIDE), state.gait.amount) : still
  if (state.pose === 'carry') return { ...pose, arms: [CARRYING, CARRYING] }
  if (state.pose === 'salute') return { ...pose, arms: [pose.arms[0], SALUTING] }
  return pose
}
