import type { Vec3 } from '../../math/tuples'
import { pose, STACK_BASE_Y, type ActorPose } from '../../learn/apolloRoute/closeupChoreography'

// The Saturn V from the pad to orbit, in Columbia's frame (+Y its nose): whole on the pad, then
// leaving behind - as the launch vehicle report times them - the first stage at 2:42.3, the ring
// between it and the second half a minute later (3:12.3), the escape tower with the cover over the
// command module (3:17.9), the second stage at 9:09.0. Each falls back along the stack's axis as the
// two parts' accelerations had it: the stage's retro-rockets braking it, the rest's ullage motors and
// then its engines pushing on (thrusts and masses APPROX, from the launch vehicle's figures); the
// tower pulled away ahead by its own motor, its pitch motor taking it off to the side. They turn over
// slowly as they go.

export const S_IC_SEPARATION = 162.3
export const S_II_IGNITION = 164.0
export const RING_JETTISON = 192.3
export const TOWER_JETTISON = 197.9
export const S_II_SEPARATION = 549.0
export const S_IVB_IGNITION = 552.2
// The third stage's first cutoff and orbit insertion.
export const S_IVB_CUTOFF = 699.33
export const ORBIT_INSERTION = 709.33

// Parts of the Saturn V never seen in flight (its insides, Eagle within the adapter, the figure for
// scale) - and its plain service module: Columbia's own model sits in its place, as it does in Earth
// orbit after. Its plain command module stays under the escape tower's cover (Columbia's own is a
// little wider than the cover); with the tower gone Columbia's own shows.
const HIDDEN = { sicInside: 0, siiInside: 0, sivbInside: 0, lm: 0, person: 0, sm: 0 }
const ONLY = (...parts: string[]): Record<string, number> => {
  const all = ['les', 'cm', 'sm', 'sla', 'lm', 'iu', 'sivb', 'sivbInside', 'sivbEngine', 'sii', 'siiRing', 'siiInside', 'siiEngines', 'sic', 'sicInside', 'sicEngines', 'person']
  return Object.fromEntries(all.map((part) => [part, parts.includes(part) ? 1 : 0]))
}

// How far a falling part has dropped back (m) `t` seconds after it was let go: braked hard for a
// moment (or not), coasting apart, then the rest's engine pushing on from `push` seconds after.
function apart(t: number, brake: { accel: number; seconds: number }, push: { after: number; accel: number }): number {
  if (t <= 0) return 0
  const braked = Math.min(t, brake.seconds)
  const speed = brake.accel * brake.seconds
  const coasted = Math.max(0, Math.min(t, push.after) - brake.seconds)
  const pushed = Math.max(0, t - push.after)
  return 0.5 * brake.accel * braked * braked + speed * coasted + speed * pushed + 0.5 * push.accel * pushed * pushed
}

// The S-IC's eight retro-rockets (some 3.1 MN for 0.66 s on 140 t), the S-II's engines up to
// 0.65 g after it lit.
const S_IC_FALL = { brake: { accel: 22, seconds: 0.66 }, push: { after: S_II_IGNITION - S_IC_SEPARATION, accel: 6.4 } }
// The ring slides off the J-2s as the S-II pulls away at 0.75 g.
const RING_FALL = { brake: { accel: 0, seconds: 0 }, push: { after: 0, accel: 7.3 } }
// The S-II's four retro-rockets (some 0.6 MN on 45 t for 1.5 s); the S-IVB at 0.6 g once lit.
const S_II_FALL = { brake: { accel: 4, seconds: 1.5 }, push: { after: S_IVB_IGNITION - S_II_SEPARATION, accel: 6.1 } }

// The escape tower: ahead at some 25 m/s² over its motor's second, then falling back on the stack's
// 0.8 g; aside at 6 m/s² for a second, coasting on.
function towerAway(t: number): Vec3 {
  const ahead = t < 1 ? 12.5 * t * t : 12.5 + 25 * (t - 1) - 4 * (t - 1) * (t - 1)
  const aside = t < 1 ? 3 * t * t : 3 + 6 * (t - 1)
  return [aside, ahead, 0]
}

// A part let go, in Columbia's frame: dropped back `back` m (and moved `off`), turning over slowly
// about its own middle (model frame) `seconds` after.
interface Fall {
  parts: Record<string, number>
  middle: number
  back: number
  off?: Vec3
  tumble?: number
}
function falling({ parts, middle, back, off = [0, 0, 0], tumble = 0.03 }: Fall, seconds: number): ActorPose {
  return pose('saturnV', { translation: [off[0], STACK_BASE_Y - back + off[1], off[2]], pivot: [0, middle, 0], rotation: { x: tumble * seconds, y: 0.02 * seconds }, visibility: parts })
}

// The stack itself: what is still on it.
function stack(get: number): ActorPose {
  const on = {
    ...HIDDEN,
    les: get < TOWER_JETTISON ? 1 : 0,
    cm: get < TOWER_JETTISON ? 1 : 0,
    sic: get < S_IC_SEPARATION ? 1 : 0,
    sicEngines: get < S_IC_SEPARATION ? 1 : 0,
    siiRing: get < RING_JETTISON ? 1 : 0,
    sii: get < S_II_SEPARATION ? 1 : 0,
    siiEngines: get < S_II_SEPARATION ? 1 : 0,
  }
  return pose('saturnV', { translation: [0, STACK_BASE_Y, 0], visibility: on })
}

// What falls away at a moment, each a model of its own (the renderer's spare Saturn Vs). Out of
// sight after some minutes.
const GONE_AFTER = 240
export function droppedAt(get: number): ActorPose[] {
  const since = (moment: number) => get - moment
  const dropped: ActorPose[] = []
  const add = (moment: number, make: (t: number) => ActorPose) => {
    const t = since(moment)
    if (t >= 0 && t < GONE_AFTER) dropped.push(make(t))
  }
  add(S_IC_SEPARATION, (t) => falling({ parts: ONLY('sic', 'sicEngines'), middle: 21, back: apart(t, S_IC_FALL.brake, S_IC_FALL.push) }, t))
  add(RING_JETTISON, (t) => falling({ parts: ONLY('siiRing'), middle: 44.5, back: apart(t, RING_FALL.brake, RING_FALL.push), tumble: 0.08 }, t))
  add(TOWER_JETTISON, (t) => falling({ parts: ONLY('les'), middle: 105, back: 0, off: towerAway(t), tumble: 0.05 }, t))
  add(S_II_SEPARATION, (t) => falling({ parts: ONLY('sii', 'siiEngines'), middle: 66, back: apart(t, S_II_FALL.brake, S_II_FALL.push) }, t))
  return dropped
}

// Columbia's actors from the pad to orbit insertion: the stack, and Columbia itself on top (inside
// the escape tower's cover until the tower goes).
export function launchStack(get: number): ActorPose[] {
  return [stack(get), pose('csm', { visibility: { person: 0, cm: get < TOWER_JETTISON ? 0 : 1 } })]
}
