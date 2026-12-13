import { describe, expect, it } from 'vitest'
import { bounceFrom, EARTH_LIGHT, MOON_LIGHT } from '../src/missions/apollo11/spaceLight'

describe('the light a body throws back onto a craft', () => {
  const toSun: [number, number, number] = [1, 0, 0]
  const moon = { ...MOON_LIGHT, centreKm: [0, 0, 0] as [number, number, number] }

  it('is strongest over the day side, none over the night side', () => {
    const overDay = bounceFrom([1850, 0, 0], [moon], toSun)!
    const overNight = bounceFrom([-1850, 0, 0], [moon], toSun)!
    expect(overDay.strength).toBeGreaterThan(0.1)
    expect(overNight.strength).toBeCloseTo(0, 6)
    expect(overDay.direction[0]).toBeCloseTo(-1, 6)
  })

  it("is Earth's near Earth and the Moon's near the Moon", () => {
    const earth = { ...EARTH_LIGHT, centreKm: [0, 0, 0] as [number, number, number] }
    const farMoon = { ...MOON_LIGHT, centreKm: [384_000, 0, 0] as [number, number, number] }
    expect(bounceFrom([0, 6600, 0], [earth, farMoon], toSun)!.color).toEqual(EARTH_LIGHT.color)
    expect(bounceFrom([384_000, 1850, 0], [earth, farMoon], toSun)!.color).toEqual(MOON_LIGHT.color)
  })
})

describe("the tour's film light", () => {
  it("keeps the body's light thrown back, but turned down - the shadow side dark enough to model the craft", async () => {
    const { filmBounce, FILM_BOUNCE_SHARE } = await import('../src/missions/apollo11/spaceLight')
    const bounce = { direction: [0, -1, 0] as [number, number, number], strength: 0.45, color: [0.62, 0.76, 1] as [number, number, number], cosRadius: 0.3 }
    const film = filmBounce(bounce)!
    expect(film.strength).toBeCloseTo(0.45 * FILM_BOUNCE_SHARE, 6)
    expect(FILM_BOUNCE_SHARE).toBeLessThan(0.6)
    expect(film.direction).toEqual(bounce.direction)
    expect(filmBounce(null)).toBeNull()
  })
})
