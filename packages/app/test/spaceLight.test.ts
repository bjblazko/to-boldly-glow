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

describe("the tour's film light in a body's shadow", () => {
  it('in the Sun: the Sun, hardly any fill', async () => {
    const { filmLight } = await import('../src/missions/apollo11/spaceLight')
    expect(filmLight(1)).toEqual({ sun: 1.15, fill: 0.012 })
  })

  it("in the shadow: a dim key from the Sun's side that models the hull (day for night), not a flat fill", async () => {
    const { filmLight } = await import('../src/missions/apollo11/spaceLight')
    const night = filmLight(0)
    expect(night.sun).toBeGreaterThan(0.15)
    expect(night.sun).toBeLessThan(0.35)
    expect(night.fill).toBeLessThan(night.sun / 4)
  })
})

describe("the film's key light on a long craft", () => {
  const angle = (a: number[], b: number[]) => (Math.acos(Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (Math.hypot(...a) * Math.hypot(...b))) * 180) / Math.PI
  const axis: [number, number, number] = [0, 1, 0]

  it('is turned away from the craft’s length where the Sun stands nearly along it - a cylinder lit along its length shows no shape', async () => {
    const { keyLight, KEY_FROM_AXIS } = await import('../src/missions/apollo11/spaceLight')
    for (const sun of [[0.1, 0.99, 0], [0.05, -0.99, 0.1], [0, 1, 0]]) {
      const key = keyLight(sun as [number, number, number], axis)
      expect(angle(key, axis)).toBeCloseTo(KEY_FROM_AXIS, 0)
      // Still from the Sun's end of the craft.
      expect(Math.sign(key[1])).toBe(Math.sign(sun[1]))
    }
  })

  it('is the Sun itself where it already lights the craft from the side', async () => {
    const { keyLight } = await import('../src/missions/apollo11/spaceLight')
    const sun: [number, number, number] = [0.94, 0.34, 0]
    expect(keyLight(sun, axis)).toEqual(sun)
  })
})

describe("the film's key, cheated, seen from the camera", () => {
  it('comes from across the view, so the line between light and shade runs down the craft’s length in the picture', async () => {
    const { keyLight, KEY_FROM_AXIS } = await import('../src/missions/apollo11/spaceLight')
    const axis: [number, number, number] = [0, 1, 0]
    const sun: [number, number, number] = [0, 0.95, Math.sqrt(1 - 0.95 * 0.95)]
    // The camera off to the side the Sun leans toward (+z): lit from there, the key would face it.
    const toCamera: [number, number, number] = [0, 0, 1]
    const key = keyLight(sun, axis, toCamera)
    expect(Math.abs(key[2])).toBeLessThan(0.05)
    expect(Math.abs(key[0])).toBeCloseTo(Math.sin((KEY_FROM_AXIS * Math.PI) / 180), 2)
    expect(key[1]).toBeGreaterThan(0)
  })
})

describe("the film's cheated key, as the camera moves", () => {
  it('turns smoothly: never a jump in the light from one frame to the next', async () => {
    const { keyLight } = await import('../src/missions/apollo11/spaceLight')
    const axis: [number, number, number] = [0, 1, 0]
    const sun: [number, number, number] = [0.3, 0.95, 0.1]
    let last: number[] | null = null
    for (let a = 0; a <= 2 * Math.PI; a += 0.01) {
      const key = keyLight(sun, axis, [Math.cos(a), 0, Math.sin(a)])
      if (last) expect(Math.hypot(...key.map((v, k) => v - last![k]))).toBeLessThan(0.05)
      last = key
    }
  })
})
