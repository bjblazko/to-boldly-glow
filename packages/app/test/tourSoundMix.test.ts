import { describe, expect, it } from 'vitest'
import { knocksBetween, radioAt } from '../src/missions/apollo11/tourSoundEvents'
import { enginesAt, soundLevels, type SoundMoment } from '../src/missions/apollo11/tourSoundMix'

const T = (hours: number, minutes: number, seconds = 0) => hours * 3600 + minutes * 60 + seconds

const at = (moment: Partial<SoundMoment>): SoundMoment => ({ stationId: 'launch', get: -20, rate: 1, engineM: 300, heightKm: null, subject: 'columbia', rcs: 0, ...moment })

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

  it('hears the cabin in space, the burns through the hull - another craft’s faintly - and nothing out on the Moon', () => {
    const loi = soundLevels(at({ stationId: 'loi', get: T(75, 52), engineM: null }))
    expect(loi.cabin).toBe(1)
    expect(loi.hull).toBeGreaterThan(0.5)
    expect(soundLevels(at({ stationId: 'coast', get: T(30, 0), engineM: null })).hull).toBe(0)
    const descent = { stationId: 'landing', get: T(102, 40), engineM: null }
    expect(soundLevels(at({ ...descent, subject: 'eagle' })).hull).toBeGreaterThan(soundLevels(at({ ...descent, subject: 'columbia' })).hull)
    expect(soundLevels(at({ ...descent, subject: 'eagle' })).cabinTone).toBeGreaterThan(soundLevels(at({ ...descent, subject: 'columbia' })).cabinTone)
    const surface = soundLevels(at({ stationId: 'moonwalk', get: T(110, 0), engineM: null }))
    expect(surface.cabin + surface.hull + surface.roar).toBe(0)
  })

  it('pulses with the thrusters, but not while sped far up', () => {
    expect(soundLevels(at({ stationId: 'docking', get: T(3, 16), rcs: 2 })).rcs).toBeGreaterThan(0)
    expect(soundLevels(at({ stationId: 'docking', get: T(3, 16), rcs: 2, rate: 90 })).rcs).toBe(0)
  })

  it('knocks at the docking and the stagings, and has the radio on at the 1202 alarm and the landing', () => {
    expect(knocksBetween(T(3, 24, 3), T(3, 24, 4)).map((k) => k.kind)).toEqual(['clunk'])
    expect(knocksBetween(160, 165)).toHaveLength(1)
    expect(radioAt(T(102, 38, 30))?.offset).toBeCloseTo(15)
    expect(radioAt(T(102, 45, 40))?.clip.file).toBe('sound/radioLanding')
    expect(radioAt(T(50, 0))).toBeNull()
  })
})
