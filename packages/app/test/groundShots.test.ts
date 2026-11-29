import { mat4 } from 'gl-matrix'
import { describe, expect, it } from 'vitest'
import { frame, type ShotContext } from '../src/missions/apollo11/shots'

// A site at the scene's origin with up along +Z (so east is +Y there: cross([0, 0, 1], up) is
// degenerate - the shots take east from the Moon's axes as cross(z, up); here up is +X).
const context: ShotContext = {
  seconds: 0,
  subjectKm: [0.000001, 0, 0],
  turn: mat4.create(),
  velocity: [0, 1, 0],
  up: [1, 0, 0],
  size: 9,
  centre: [0, 3.5, 0],
  earthKm: [3e5, 0, 0],
  moonKm: [-1737.4, 0, 0],
  toSun: [0, 1, 0],
  otherKm: null,
  otherTurn: null,
  siteKm: [0, 0, 0],
  siteUp: [1, 0, 0],
}

describe('a camera on the ground', () => {
  it('looks at the point on the ground it is given (east, north, height), not at the craft', () => {
    const framing = frame({ kind: 'ground', lens: 'normal', east: 0, north: -10, height: 1.6, look: [0, 5, 1.2] }, context)
    // East is +Y, north +Z, up +X here (see above).
    expect(framing.lookKm[0] * 1000).toBeCloseTo(1.2, 3)
    expect(framing.lookKm[1] * 1000).toBeCloseTo(0, 3)
    expect(framing.lookKm[2] * 1000).toBeCloseTo(5, 3)
  })
})

describe('a camera in the cabin', () => {
  it('stands at its eye in the craft, looks at its point and says it is inside', () => {
    const framing = frame({ kind: 'cabin', lens: 'wide', eye: [0.5, 5.28, 0.95], look: [0.6, 4.6, 3] }, context)
    expect(framing.inside).toBe(true)
    expect(framing.eyeKm.map((v) => v * 1000)).toEqual([0.501, 5.28, 0.95].map((v) => expect.closeTo(v, 3) as number))
  })
})
