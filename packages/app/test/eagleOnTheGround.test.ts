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
})
