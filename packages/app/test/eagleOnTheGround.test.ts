import { vec3 } from 'gl-matrix'
import { describe, expect, it } from 'vitest'
import { Apollo11Scene } from '../src/missions/apollo11/apollo11Scene'
import { craftAt } from '../src/missions/apollo11/craftChoreography'
import { craftTurns } from '../src/missions/apollo11/craftTurns'
import { siteWest } from '../src/missions/apollo11/siteGround'
import { realApollo11Trajectory } from './support/apollo11Files'

const T = (h: number, m: number, s = 0) => h * 3600 + m * 60 + s

describe('Eagle on the Moon', () => {
  it('stands with its ladder (+Z) to the west, as the ALSJ has it, all the time it is down', () => {
    const scene = new Apollo11Scene(realApollo11Trajectory())
    for (const get of [T(102, 50), T(109, 24), T(110, 10), T(124, 21)]) {
      scene.setMoment(get, 'eagle')
      const turn = craftTurns(scene, craftAt(get)).eagle!
      const ladder = vec3.transformMat4(vec3.create(), [0, 0, 1], turn)
      const west = siteWest(scene)!
      expect(vec3.dot(vec3.normalize(ladder, ladder), west as vec3), `at ${get}`).toBeGreaterThan(0.99)
    }
  })

  it.each([
    ['comes down', T(102, 40), T(102, 46, 30)],
    ['lifts off and turns toward Columbia', T(124, 21, 50), T(124, 46)],
  ])('%s without spinning: its front turns no more than a few degrees a second', (_, from, to) => {
    const scene = new Apollo11Scene(realApollo11Trajectory())
    let last: vec3 | null = null
    let worst = 0
    for (let get = from; get < to; get += 0.5) {
      scene.setMoment(get, 'eagle')
      const front = vec3.transformMat4(vec3.create(), [0, 0, 1], craftTurns(scene, craftAt(get)).eagle!)
      expect([...front].every(Number.isFinite), `at ${get}`).toBe(true)
      if (last) worst = Math.max(worst, (Math.acos(Math.max(-1, Math.min(1, vec3.dot(front, last)))) * 180) / Math.PI / 0.5)
      last = front
    }
    expect(worst).toBeLessThan(6)
  })
})
