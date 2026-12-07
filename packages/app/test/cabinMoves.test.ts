import { describe, expect, it } from 'vitest'
import { glance, handheld } from '../src/missions/apollo11/cabinMoves'
import type { Vec3 } from '../src/math/tuples'

const angle = (a: Vec3, b: Vec3) => Math.acos(Math.min(1, (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (Math.hypot(...a) * Math.hypot(...b)))) * (180 / Math.PI)

describe('a camera held by hand in the cabin', () => {
  it('sways a little - under a degree, a couple of centimetres - and the same at the same moment', () => {
    let most = { turn: 0, shift: 0 }
    for (let t = 0; t < 60; t += 0.05) {
      const h = handheld(t)
      most = { turn: Math.max(most.turn, Math.abs(h.yaw), Math.abs(h.pitch), Math.abs(h.roll)), shift: Math.max(most.shift, Math.hypot(...h.shift)) }
    }
    expect(most.turn).toBeGreaterThan(0.15)
    expect(most.turn).toBeLessThan(1)
    expect(most.shift).toBeLessThan(0.03)
    expect(handheld(12.3)).toEqual(handheld(12.3))
  })

  it('moves smoothly: never more than a few hundredths of a degree from one frame to the next', () => {
    for (let t = 0; t < 30; t += 1 / 60) {
      const [a, b] = [handheld(t), handheld(t + 1 / 60)]
      expect(Math.abs(b.yaw - a.yaw)).toBeLessThan(0.05)
      expect(Math.abs(b.pitch - a.pitch)).toBeLessThan(0.05)
    }
  })
})

describe('a look round the cabin and out of its window', () => {
  const eye: Vec3 = [0, 0, 0]
  const looks: Vec3[] = [[0, 1, 0], [1, 1, 0], [0, 1, 1]]

  it('rests on each point in turn, the first at the start and the last at the end', () => {
    expect(angle(glance(eye, looks, 0), looks[0])).toBeLessThan(0.01)
    expect(angle(glance(eye, looks, 1), looks[2])).toBeLessThan(0.01)
    // A while on each before turning to the next.
    expect(angle(glance(eye, looks, 0.1), looks[0])).toBeLessThan(0.01)
    expect(angle(glance(eye, looks, 0.5), looks[1])).toBeLessThan(0.01)
  })

  it('turns between them without a jump', () => {
    let last = glance(eye, looks, 0)
    for (let p = 0.005; p <= 1; p += 0.005) {
      const now = glance(eye, looks, p)
      expect(angle(now, last)).toBeLessThan(3)
      last = now
    }
  })

  it('with one point only looks at it', () => {
    expect(angle(glance(eye, [[0, 2, 0]], 0.7), [0, 1, 0])).toBeLessThan(0.01)
  })
})
