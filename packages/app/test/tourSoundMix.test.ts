import { describe, expect, it } from 'vitest'
import { enginesAt, soundLevels, type SoundMoment } from '../src/missions/apollo11/tourSoundMix'

const at = (moment: Partial<SoundMoment>): SoundMoment => ({ stationId: 'launch', get: -20, rate: 1, engineM: 300, heightKm: null, ...moment })

describe("the Apollo 11 tour's sound", () => {
  it('hears the marsh before the launch, its birds silent once the roar is there', () => {
    expect(soundLevels(at({ get: -20 })).marsh).toBe(1)
    expect(soundLevels(at({ get: -20 })).roar).toBe(0)
    expect(soundLevels(at({ get: 0 })).marsh).toBe(0)
    expect(soundLevels(at({ get: 0 })).roar).toBeGreaterThan(0.5)
  })

  it('hears the roar late from afar, by the time sound takes', () => {
    // From the press site, 5 km off: the engines lit 6.4 s before liftoff are heard some 8 s after it.
    expect(soundLevels(at({ get: 5, engineM: 5000 })).roar).toBe(0)
    expect(soundLevels(at({ get: 15, engineM: 5000 })).roar).toBeGreaterThan(0)
    // ...duller and quieter than near.
    const near = soundLevels(at({ get: 20, engineM: 200 }))
    const far = soundLevels(at({ get: 20, engineM: 5000 }))
    expect(far.roar).toBeLessThan(near.roar)
    expect(far.roarCutoff).toBeLessThan(near.roarCutoff)
  })

  it('loses the roar in thin air, the rumble through the hull staying on board', () => {
    const low = soundLevels(at({ stationId: 'ascent', get: 100, engineM: 60, heightKm: 20 }))
    const high = soundLevels(at({ stationId: 'ascent', get: 400, engineM: 60, heightKm: 150 }))
    expect(high.roar).toBeLessThan(0.01)
    expect(high.hull).toBeGreaterThan(0.3)
    expect(low.roar).toBeGreaterThan(high.roar)
  })

  it('goes quiet between the stages and after the cutoff', () => {
    expect(enginesAt(163)).toBe(0)
    expect(enginesAt(300)).toBeGreaterThan(0)
    expect(enginesAt(705)).toBe(0)
  })

  it('steps back while the tour runs fast, slower and deeper in slow motion', () => {
    expect(soundLevels(at({ stationId: 'ascent', get: 300, engineM: 60, heightKm: 120, rate: 40 })).hull).toBeLessThan(soundLevels(at({ stationId: 'ascent', get: 300, engineM: 60, heightKm: 120 })).hull)
    expect(soundLevels(at({ get: 1, rate: 0.25 })).roarSpeed).toBeLessThan(1)
  })
})
