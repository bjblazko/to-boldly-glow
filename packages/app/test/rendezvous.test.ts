import { mat4, vec3 } from 'gl-matrix'
import { describe, expect, it } from 'vitest'
import { Apollo11Scene } from '../src/missions/apollo11/apollo11Scene'
import { craftAt } from '../src/missions/apollo11/craftChoreography'
import { craftTurns, eaglePlaceKm } from '../src/missions/apollo11/craftTurns'
import { realApollo11Trajectory } from './support/apollo11Files'

const T = (h: number, m: number, s = 0) => h * 3600 + m * 60 + s

// Eagle's place in Columbia's frame (m), as it is drawn.
function eagleInColumbia(scene: Apollo11Scene, get: number): vec3 {
  scene.setMoment(get, 'columbia')
  const cast = craftAt(get)
  const turn = craftTurns(scene, cast).columbia!
  const [eagle, columbia] = [eaglePlaceKm(scene, cast, turn)!, scene.craftKm('columbia')!]
  const rel = vec3.fromValues((eagle[0] - columbia[0]) * 1000, (eagle[1] - columbia[1]) * 1000, (eagle[2] - columbia[2]) * 1000)
  return vec3.transformMat4(rel, rel, mat4.invert(mat4.create(), turn)!)
}

describe('the rendezvous', () => {
  it('brings Eagle in along the docking axis ahead of Columbia from some minutes before (the tour shows it from 128:02:30), closing all the time, no up and down', () => {
    const scene = new Apollo11Scene(realApollo11Trajectory())
    let last = Infinity
    for (let get = T(127, 59); get < T(128, 3); get += 10) {
      const rel = eagleInColumbia(scene, get)
      expect(Math.hypot(rel[0], rel[2]), `off the axis at ${get}`).toBeLessThan(0.5)
      expect(rel[1], `ahead at ${get}`).toBeGreaterThan(0)
      expect(rel[1], `closing at ${get}`).toBeLessThanOrEqual(last + 1e-6)
      last = rel[1]
    }
  })
})

describe("Eagle's ascent stage cast off (130:09:31.2)", () => {
  it('stays docked until then, then drifts away ahead of Columbia and is gone a few minutes later', () => {
    const lm = (get: number) => craftAt(get).columbia.find((actor) => actor.model === 'lm')
    const docked = lm(T(130, 9, 30))!.translation[1]
    expect(lm(T(130, 9, 51))!.translation[1]).toBeGreaterThan(docked + 5)
    expect(lm(T(130, 20))).toBeUndefined()
  })
})
