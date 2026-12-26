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

// Eagle's roof and front as drawn (scene frame): turned by its own attitude, or posed upside down on
// Columbia's nose (in Columbia's frame) from the stationkeeping on.
function eagleAxes(scene: Apollo11Scene, get: number): { roof: vec3; front: vec3 } {
  scene.setMoment(get, 'columbia')
  const cast = craftAt(get)
  const turns = craftTurns(scene, cast)
  const flip = cast.eagle!.frame === 'columbia' ? mat4.fromXRotation(mat4.create(), cast.eagle!.pose.rotation.x) : mat4.create()
  const m = mat4.multiply(mat4.create(), turns.eagle!, flip)
  const axis = (v: [number, number, number]) => vec3.normalize(vec3.create(), vec3.transformMat4(vec3.create(), v, mat4.fromValues(m[0], m[1], m[2], 0, m[4], m[5], m[6], 0, m[8], m[9], m[10], 0, 0, 0, 0, 1)))
  return { roof: axis([0, 1, 0]), front: axis([0, 0, 1]) }
}

describe('Eagle on its way up to Columbia', () => {
  it('points its front - its windows, its radar - at Columbia, as the crew tracked it', () => {
    const scene = new Apollo11Scene(realApollo11Trajectory())
    for (const get of [T(125, 30), T(127, 20), T(127, 45)]) {
      scene.setMoment(get, 'columbia')
      const [e, c] = [scene.craftKm('eagle')!, scene.craftKm('columbia')!]
      const toward = vec3.normalize(vec3.create(), [c[0] - e[0], c[1] - e[1], c[2] - e[2]])
      expect(vec3.dot(eagleAxes(scene, get).front, toward), `at ${get}`).toBeGreaterThan(0.99)
    }
  })

  it('turns its roof to Columbia before it is posed on the docking axis: no jump at the stationkeeping', () => {
    const scene = new Apollo11Scene(realApollo11Trajectory())
    const [before, after] = [eagleAxes(scene, T(127, 52, 5)), eagleAxes(scene, T(127, 52, 6))]
    expect(vec3.dot(before.roof, after.roof)).toBeGreaterThan(Math.cos((3 * Math.PI) / 180))
    expect(vec3.dot(before.front, after.front)).toBeGreaterThan(Math.cos((3 * Math.PI) / 180))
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
