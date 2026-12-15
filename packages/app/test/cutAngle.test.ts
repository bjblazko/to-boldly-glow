import { describe, expect, it } from 'vitest'
import { MIN_CUT_ANGLE, cutShift, type ShotView } from '../src/missions/apollo11/cutAngle'

// A view `degrees` from straight across the craft's length (+Y) toward its nose, the craft `share`
// high (turned round the z axis).
const view = (degrees: number, share = 0.5): ShotView => ({ view: [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180), 0], share })
const angleBetween = (a: ShotView, b: ShotView) => Math.abs(Math.acos(a.view[1]) - Math.acos(b.view[1])) * (180 / Math.PI)

describe('cutShift', () => {
  it('leaves the first shot of all as it is', () => {
    expect(cutShift(undefined, () => view(0))).toBe(0)
  })

  it('turns a shot from nearly the same angle and size away, past the least angle for a cut', () => {
    const last = view(10)
    const shift = cutShift(last, (s) => view(20 + s))
    expect(shift).not.toBe(0)
    expect(angleBetween(view(20 + shift), last)).toBeGreaterThanOrEqual(MIN_CUT_ANGLE)
  })

  it('turns the way that leaves it farther from the last angle', () => {
    expect(cutShift(view(30), (s) => view(20 + s))).toBeLessThan(0)
  })

  it('counts the other side across the craft as the same view (its profile mirrored)', () => {
    const mirrored: ShotView = { view: [-1, 0.05, 0], share: 0.5 }
    expect(cutShift(view(0), (s) => (s === 0 ? mirrored : view(s)))).not.toBe(0)
  })

  it('leaves a shot from another angle as it is', () => {
    expect(cutShift(view(0), (s) => view(90 + s))).toBe(0)
  })

  it('leaves a cut in or out (the craft much bigger or smaller) as it is', () => {
    expect(cutShift(view(0, 0.2), (s) => view(5 + s, 0.55))).toBe(0)
  })

  it('leaves a shot that does not turn (a hull or a body shot) as it is', () => {
    expect(cutShift(view(0), () => view(5))).toBe(0)
  })
})
