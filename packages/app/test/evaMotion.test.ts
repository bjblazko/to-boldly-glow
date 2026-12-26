import { mat4, vec3 } from 'gl-matrix'
import { describe, expect, it } from 'vitest'
import { BONES, joint, SOLE, type Side } from '../src/missions/apollo11/evaBones'
import { figurePose } from '../src/missions/apollo11/evaMotion'
import { boneFolds, boneMatrices } from '../src/missions/apollo11/evaSkeleton'
import type { CrewState } from '../src/missions/apollo11/evaTimeline'

// Where a sole's middle is in the figure's frame.
function sole(m: mat4, side: Side): vec3 {
  const ankle = joint('ankle', side)
  return vec3.transformMat4(vec3.create(), [ankle[0], ankle[1] - SOLE.below, ankle[2] + (SOLE.heel + SOLE.toe) / 2], m)
}

const walking = (travelled: number): CrewState => ({ pose: 'walk', east: 0, north: 0, facing: 0, gait: { travelled, amount: 1 } })

describe('the moonwalkers moving', () => {
  it('stands on its feet, never in the ground, whatever it does', () => {
    const states: CrewState[] = [{ pose: 'stand', east: 0, north: 0, facing: 0 }, { pose: 'carry', east: 0, north: 0, facing: 0 }, { pose: 'salute', east: 0, north: 0, facing: 0 }, { pose: 'climb', ladder: 1.3 }, walking(0.4)]
    for (const state of states) {
      const bones = boneMatrices(figurePose(state, 12, 1))
      expect(Math.min(sole(bones.footL, 0)[1], sole(bones.footR, 1)[1])).toBeGreaterThan(-0.02)
    }
  })

  it.each([false, true])('lopes (or hops: %s) without its feet sliding: a foot on the ground stays where it is', (hop) => {
    for (const side of [0, 1] as const) {
      const planted: number[] = []
      for (let travelled = 0; travelled <= 3; travelled += 0.02) {
        const state = walking(travelled)
        const bones = boneMatrices(figurePose({ ...state, gait: { ...state.gait!, hop } }, 0, 0))
        const p = sole(side === 0 ? bones.footL : bones.footR, side)
        if (p[1] < 0.03) planted.push(p[2] + travelled)
      }
      expect(planted.length).toBeGreaterThan(20)
      // Within one stance the foot keeps its place (to a few centimetres); its places a stride apart.
      const stances = planted.reduce<number[][]>((groups, z) => {
        const last = groups.at(-1)
        if (last && Math.abs(z - last.at(-1)!) < 0.2) last.push(z)
        else groups.push([z])
        return groups
      }, [])
      for (const stance of stances) expect(Math.max(...stance) - Math.min(...stance)).toBeLessThan(0.08)
    }
  })

  it('has both feet off the ground between steps (the lope), and none in standing', () => {
    const lift = (travelled: number) => figurePose(walking(travelled), 0, 0).lift
    expect(Math.max(...Array.from({ length: 30 }, (_, i) => lift(i * 0.05)))).toBeGreaterThan(0.04)
    expect(figurePose({ pose: 'stand', east: 0, north: 0, facing: 0 }, 3, 0).lift).toBe(0)
  })

  it('gives every bone of the model a fold', () => {
    const folds = boneFolds(figurePose({ pose: 'stand', east: 0, north: 0, facing: 0 }, 0, 0), BONES.map((id) => ({ id })))
    expect(folds).toHaveLength(BONES.length)
    for (const fold of folds) expect(fold).toHaveLength(12)
  })
})
