import { describe, expect, it } from 'vitest'
import { Shutter } from '../src/bloom/shutter'

describe("the film camera's shutter", () => {
  it('shows 24 pictures a second, each the mean of the frames drawn in the first half of its frame', () => {
    const shutter = new Shutter()
    const steps = Array.from({ length: 120 }, (_, i) => shutter.step(i / 120, 24))
    expect(steps.filter((s) => s.show).length).toBe(23)
    // 120 Hz: five frames a film frame, the first three in the open half (0, 0.2, 0.4).
    expect(steps.slice(5, 10).map((s) => s.expose)).toEqual([true, true, true, false, false])
    expect(steps.slice(5, 8).map((s) => s.weight)).toEqual([1, 1 / 2, 1 / 3])
  })

  it('takes a frame for every picture on a slow device', () => {
    const shutter = new Shutter()
    const steps = Array.from({ length: 20 }, (_, i) => shutter.step(i / 20 + 0.03, 24))
    expect(steps.every((s) => !s.expose || s.weight > 0)).toBe(true)
    expect(steps.filter((s) => s.show).length).toBeGreaterThan(15)
  })
})
