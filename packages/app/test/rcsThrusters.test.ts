import { mat4 } from 'gl-matrix'
import { describe, expect, it } from 'vitest'
import { firing, pushAt, RCS_NOZZLES } from '../src/missions/apollo11/rcsThrusters'

// A move eased in and out (smoothstep) over [0, 100] s: `metres` along +Y, or a half turn about X.
const ease = (get: number) => {
  const u = Math.min(Math.max(get / 100, 0), 1)
  return u * u * (3 - 2 * u)
}
const sliding = (get: number) => mat4.fromTranslation(mat4.create(), [0, 18 * ease(get), 0])
const turning = (get: number) => mat4.fromXRotation(mat4.create(), Math.PI * ease(get))

describe('pushAt', () => {
  it('pushes the way a move starts, and the other way as it stops', () => {
    expect(pushAt(sliding, 5).force[1]).toBeCloseTo(1, 6)
    expect(pushAt(sliding, 95).force[1]).toBeCloseTo(-1, 6)
  })

  it('coasts in the middle of a move, and before and after it', () => {
    for (const get of [50, -200, 300]) expect(Math.hypot(...pushAt(sliding, get).force)).toBe(0)
  })

  it('turns: a twist about the axis of the turn at its start, the other way at its end', () => {
    expect(pushAt(turning, 5).torque[0]).toBeCloseTo(1, 6)
    expect(pushAt(turning, 95).torque[0]).toBeCloseTo(-1, 6)
    expect(Math.hypot(...pushAt(turning, 5).force)).toBe(0)
  })
})

describe('firing', () => {
  it('fires the nozzles that push the craft the way it is to go: up, the four pointing down', () => {
    const fired = firing('csm', { force: [0, 1, 0], torque: [0, 0, 0] })
    expect(fired).toHaveLength(4)
    for (const nozzle of fired) expect(nozzle.way[1]).toBeCloseTo(-1, 6)
  })

  it('turns the craft with nozzles on opposite sides firing opposite ways', () => {
    const fired = firing('lm', { force: [0, 0, 0], torque: [1, 0, 0] })
    expect(fired.length).toBeGreaterThanOrEqual(2)
    const ups = new Set(fired.map((nozzle) => Math.sign(nozzle.way[1])))
    expect(ups.has(1) && ups.has(-1)).toBe(true)
  })

  it('fires nothing while coasting', () => {
    expect(firing('lm', { force: [0, 0, 0], torque: [0, 0, 0] })).toEqual([])
  })

  it('has four quads of four nozzles on each craft', () => {
    expect([RCS_NOZZLES.csm.length, RCS_NOZZLES.lm.length]).toEqual([16, 16])
  })
})
