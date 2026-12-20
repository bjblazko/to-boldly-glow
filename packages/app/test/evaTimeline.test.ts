import { describe, expect, it } from 'vitest'
import { itemState } from '../src/missions/apollo11/evaItemMotion'
import { CREW, CREW_KEYS, crewAt, footprints, itemShown, ITEM_PLACES, PAD } from '../src/missions/apollo11/evaTimeline'

const T = (h: number, m: number, s = 0) => h * 3600 + m * 60 + s

describe("Apollo 11's moonwalk", () => {
  it('keeps them apart: never walking through each other', () => {
    for (let get = CREW_KEYS.armstrong[0].get; get < CREW_KEYS.armstrong[CREW_KEYS.armstrong.length - 1].get; get += 0.5) {
      const [a, b] = [crewAt('armstrong', get), crewAt('aldrin', get)]
      if (a && b && 'east' in a && 'east' in b) expect(Math.hypot(a.east - b.east, a.north - b.north)).toBeGreaterThan(0.75)
    }
  })

  it('turns them round step by step, never swinging round at once', () => {
    for (const crew of CREW) {
      const keys = CREW_KEYS[crew]
      let last: number | null = null
      for (let get = keys[0].get; get < keys[keys.length - 1].get; get += 0.1) {
        const state = crewAt(crew, get)
        const facing = state && 'facing' in state ? state.facing : null
        if (facing !== null && last !== null) expect(Math.abs(((((facing - last) % 360) + 540) % 360) - 180)).toBeLessThan(12)
        last = facing
      }
    }
  })

  it('runs forward in time for each of the crew', () => {
    for (const crew of CREW) {
      const times = CREW_KEYS[crew].map((key) => key.get)
      expect(times).toEqual([...times].sort((a, b) => a - b))
    }
  })

  it('has Armstrong inside, on the ladder, on the footpad and then on the Moon (first step 109:24:15)', () => {
    expect(crewAt('armstrong', T(109, 15))).toBeNull()
    expect(crewAt('armstrong', T(109, 20))).toMatchObject({ pose: 'climb' })
    expect(crewAt('armstrong', T(109, 23))).toMatchObject({ pad: true })
    const onTheMoon = crewAt('armstrong', T(109, 25)) as { east: number; north: number }
    expect(onTheMoon.east).toBeLessThan(PAD[0])
    expect(crewAt('aldrin', T(109, 25))).toBeNull()
  })

  it('has Aldrin out from 109:43:47, saluting by the flag, and both back inside by the hatch closing (111:39:13)', () => {
    expect(crewAt('aldrin', T(109, 44))).toMatchObject({ pose: 'stand', act: { what: 'look' } })
    expect(crewAt('armstrong', T(109, 30))).toMatchObject({ act: { what: 'scoop' } })
    expect(crewAt('aldrin', T(110, 13, 40))).toMatchObject({ gait: { hop: true } })
    expect(crewAt('aldrin', T(110, 11))).toMatchObject({ pose: 'salute' })
    expect(crewAt('aldrin', T(111, 39, 13))).toBeNull()
    expect(crewAt('armstrong', T(111, 39, 13))).toBeNull()
  })

  it('sets the things up in order, carried out first, the solar wind collector taken in again', () => {
    expect(itemShown('flag', T(110, 8))).toBe(false)
    expect(itemShown('flag', T(110, 8, 45))).toBe(true)
    expect(itemState('flag', T(110, 8, 45))).toMatchObject({ held: 1, open: 0 })
    expect(itemState('flag', T(110, 11))).toMatchObject({ held: 0, raised: 0, open: 1 })
    expect(itemShown('flag', T(110, 11))).toBe(true)
    expect(itemShown('lrrr', T(110, 59, 30))).toBe(true)
    expect(itemShown('swc', T(111, 30))).toBe(false)
    expect(itemShown('psep', T(124, 22))).toBe(true)
  })

  it('puts the laser reflector some 18 m south of the southern footpad and the seismometer farther', () => {
    const fromPad = (item: 'lrrr' | 'psep') => Math.hypot(ITEM_PLACES[item].east, ITEM_PLACES[item].north + 4.45)
    expect(fromPad('lrrr')).toBeGreaterThan(14)
    expect(fromPad('lrrr')).toBeLessThan(21)
    expect(fromPad('psep')).toBeGreaterThan(fromPad('lrrr'))
  })

  it('leaves footprints in time order, the first ones beside the footpad just after the first step', () => {
    const prints = footprints()
    expect(prints.length).toBeGreaterThan(200)
    expect(prints.map((p) => p.get)).toEqual(prints.map((p) => p.get).sort((a, b) => a - b))
    expect(prints[0].get).toBeGreaterThanOrEqual(T(109, 24, 15))
    expect(Math.hypot(prints[0].east - PAD[0], prints[0].north - PAD[1])).toBeLessThan(1.2)
  })
})
