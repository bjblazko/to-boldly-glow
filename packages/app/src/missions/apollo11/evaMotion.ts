import { acting, mixPose as mix } from './evaActs'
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

// Standing: breathing, the weight shifting slowly from foot to foot, the hands now and then moved;
// each of the two at his own pace (`who`).
function standing(time: number, who: number): FigurePose {
  const breath = Math.sin((TAU * time) / (4.2 + who * 0.7))
  const shift = Math.sin((TAU * time) / (9 + who * 2.3) + who * 2)
  const hands = Math.sin((TAU * time) / (6.1 + who * 1.3) + who) * 0.06
  const leg = (side: number): Limb => ({ flex: 0.02, spread: 0.07 + shift * 0.02 * side, bend: 0.14 - shift * 0.05 * side })
  const arm = (side: number): Limb => ({ flex: 0.2 + hands * side, spread: 0.24, bend: 0.55 + breath * 0.03 + hands })
  // Now and then a look aside, the whole body turned.
  const glance = 0.22 * Math.sin((TAU * time) / (13 + who * 3) + who) * Math.max(0, Math.sin((TAU * time) / (31 + who * 5)))
  return { lift: 0, lean: 0.09 + breath * 0.01, sway: shift * 0.025, turn: glance, legs: [leg(1), leg(-1)], arms: [arm(1), arm(-1)] }
}

// One leg in the lope at its phase (0 to 1: forward swing, then the push back on the ground).
function lopingLeg(phase: number): Limb {
  const swing = Math.sin(TAU * phase)
  const forward = Math.max(0, Math.cos(TAU * phase))
  return { flex: 0.4 * swing + 0.05, spread: 0.08, bend: 0.22 + 0.48 * Math.pow(forward, 1.4), toe: 0.25 * Math.max(0, -swing) * forward }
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

// The kangaroo hop: both feet together, pushing off and landing on both, high in the air between.
const HOP = 1.1
function hopping(travelled: number): FigurePose {
  const u = (travelled / HOP) % 1
  const air = u > 0.15 && u < 0.85 ? Math.sin((Math.PI * (u - 0.15)) / 0.7) : 0
  // On the ground (the last and first 15 % of the hop) the feet stay put as the body goes on over
  // them: the legs sweep back under it, from ahead at landing to behind at the push; in the air
  // they swing forward again.
  const v = (u + 0.15) % 1
  const sweep = v < 0.3 ? 0.21 - 0.42 * (v / 0.3) : -0.21 + 0.42 * ((v - 0.3) / 0.7)
  const leg: Limb = { flex: sweep, spread: 0.1, bend: 0.62 - 0.45 * air, toe: 0.25 * air }
  const arm: Limb = { flex: 0.35 + 0.12 * air, spread: 0.24, bend: 0.75 }
  return { lift: 0.26 * air, lean: 0.24, sway: 0, turn: 0, legs: [leg, leg], arms: [arm, arm] }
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

// Under way, at work or standing.
function bodyPose(state: CrewState, still: FigurePose): FigurePose {
  const { gait, act } = state
  if (gait) return mix(still, gait.hop ? hopping(gait.travelled) : loping(gait.travelled / STRIDE), gait.amount)
  return act ? acting(still, act) : still
}

// The pose of one of the two (`who`: 0 Armstrong, 1 Aldrin) at a moment.
export function figurePose(state: CrewState, time: number, who: number): FigurePose {
  if ('ladder' in state && state.pose === 'climb') return climbing(state.ladder)
  const pose = bodyPose(state, standing(time, who))
  if (state.pose === 'carry') return { ...pose, arms: [CARRYING, CARRYING] }
  if (state.pose === 'salute') return { ...pose, arms: [pose.arms[0], SALUTING] }
  return pose
}
