import { describe, expect, it } from 'vitest'
import { droppedAt, launchStack, RING_JETTISON, S_IC_SEPARATION, S_II_SEPARATION, TOWER_JETTISON } from '../src/missions/apollo11/launchCast'
import { mat4 } from 'gl-matrix'
import { exhaustAt } from '../src/missions/apollo11/launchExhaust'
import { towerJettisonPlumes } from '../src/missions/apollo11/launchPlumes'

const shownOf = (get: number) => launchStack(get)[0].visibility ?? {}

describe('the Saturn V on its way up', () => {
  it('leaves its stages, the ring and the escape tower behind as timed', () => {
    expect(shownOf(S_IC_SEPARATION - 0.1).sic).toBe(1)
    expect(shownOf(S_IC_SEPARATION + 0.1).sic).toBe(0)
    expect(shownOf(RING_JETTISON + 0.1).siiRing).toBe(0)
    expect(shownOf(TOWER_JETTISON + 0.1).les).toBe(0)
    expect(shownOf(S_II_SEPARATION + 0.1).sii).toBe(0)
    expect(droppedAt(S_IC_SEPARATION - 1)).toHaveLength(0)
    expect(droppedAt(TOWER_JETTISON + 1)).toHaveLength(3)
  })

  it('drops each part back along the stack, never ahead of it (but the tower)', () => {
    for (const t of [0.5, 2, 10, 60]) {
      const [sic] = droppedAt(S_IC_SEPARATION + t)
      expect(sic.translation[1]).toBeLessThan(launchStack(S_IC_SEPARATION + t)[0].translation[1])
    }
  })

  it('throws out its exhaust from ignition on, thinning out after some minutes', () => {
    expect(exhaustAt(-10)).toHaveLength(0)
    expect(exhaustAt(2).length).toBeGreaterThan(20)
    expect(exhaustAt(2).every((puff) => puff.cover >= 0 && puff.cover <= 1 && puff.size > 0)).toBe(true)
    expect(exhaustAt(300)).toHaveLength(0)
  })

  it('fires the escape tower\'s jettison motor for a second as the tower goes, two nozzles canted apart', () => {
    const at = (t: number) => towerJettisonPlumes(TOWER_JETTISON + t, droppedAt(TOWER_JETTISON + t), mat4.create())
    expect(at(-0.1)).toHaveLength(0)
    expect(at(1.2)).toHaveLength(0)
    const [a, b] = at(0.5)
    expect(a.strength).toBeGreaterThan(0)
    expect(a.way[0] * b.way[0] + a.way[1] * b.way[1] + a.way[2] * b.way[2]).toBeLessThan(0.9)
  })
})
