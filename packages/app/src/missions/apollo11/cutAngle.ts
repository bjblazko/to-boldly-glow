import type { Vec3 } from '../../math/tuples'

// The 30-degree rule: a cut to the same craft from nearly the same angle and at nearly the same
// size reads as a jump in the picture, not a new shot. Such a shot is turned round the craft at the
// cut until it stands clearly apart from the last - unless it cuts in or out (the craft much bigger
// or smaller), which reads as a cut from any angle.

export interface ShotView {
  // From the craft to the camera (a unit vector in the craft's own frame).
  view: Vec3
  // The craft's share of the picture's height.
  share: number
}

// (More than the textbook 30: a craft seen a little from ahead and a little from behind still reads as
// the same side-on profile.)
export const MIN_CUT_ANGLE = 50
// The craft this many times bigger or smaller: a cut in or out.
const CUT_IN = 1.6
const TURNS = [45, -45, 90, -90, 180]

// The craft are round about their length (+Y): seen from one side or the other across it, they show
// the same profile - what tells two views apart is how far each looks along the craft.
const toAxis = (v: Vec3) => (Math.acos(Math.max(-1, Math.min(1, v[1]))) * 180) / Math.PI
const angle = (a: Vec3, b: Vec3) => Math.abs(toAxis(a) - toAxis(b))

// Degrees to turn the new shot round the craft by (0: as it is), given the last shot's view and the
// new one's turned by so many degrees.
export function cutShift(last: ShotView | undefined, viewAt: (shift: number) => ShotView): number {
  if (!last) return 0
  const first = viewAt(0)
  const sizes = Math.max(first.share, last.share) / Math.max(1e-6, Math.min(first.share, last.share))
  const from = angle(first.view, last.view)
  if (sizes >= CUT_IN || from >= MIN_CUT_ANGLE) return 0
  const turned = TURNS.map((shift) => ({ shift, apart: angle(viewAt(shift).view, last.view) }))
  const enough = turned.find((t, i) => t.apart >= MIN_CUT_ANGLE && (i % 2 === 1 || i === TURNS.length - 1 || t.apart >= turned[i + 1].apart))
  const best = enough ?? turned.reduce((a, b) => (b.apart > a.apart ? b : a))
  return best.apart > from + 1 ? best.shift : 0
}
