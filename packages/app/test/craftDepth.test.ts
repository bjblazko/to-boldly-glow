import { vec4 } from 'gl-matrix'
import { describe, expect, it } from 'vitest'
import { squeezedProjection } from '../src/missions/apollo11/craftPass'

const depthOf = (m: ReturnType<typeof squeezedProjection>, distance: number) => {
  const p = vec4.transformMat4(vec4.create(), [0, 0, -distance, 1], m)
  return p[2] / p[3]
}

describe("the craft pass's depth", () => {
  it('puts its near and far planes at the ends of the slice of the depth buffer it is given', () => {
    const m = squeezedProjection({ fov: 1, aspect: 1, near: 0.03, far: 5, depth: [0, 0.001] })
    expect(depthOf(m, 0.03)).toBeCloseTo(0, 8)
    expect(depthOf(m, 5)).toBeCloseTo(0.001, 8)
    const outside = squeezedProjection({ fov: 1, aspect: 1, near: 2, far: 60_000, depth: [0.001, 0.01] })
    expect(depthOf(outside, 2)).toBeCloseTo(0.001, 8)
    expect(depthOf(outside, 60_000)).toBeCloseTo(0.01, 8)
  })
})
