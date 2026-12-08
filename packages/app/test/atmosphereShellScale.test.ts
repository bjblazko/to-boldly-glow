import { describe, expect, it } from 'vitest'
import { shellRadiusFactor } from '../src/atmosphereShell/atmosphereShell'
import { PLANETS } from '../src/solarSystem/bodies'

const planet = (id: string) => PLANETS.find((candidate) => candidate.id === id)!

describe('the atmosphere shells, to scale', () => {
  it("reach Earth's air to the Kármán line, 100 km over 6,371", () => {
    expect(shellRadiusFactor(planet('earth'))).toBeCloseTo(1 + 100 / 6371, 6)
  })

  it('stay within about one percent of the radius on every planet that has one', () => {
    for (const id of ['venus', 'earth', 'jupiter', 'saturn', 'uranus', 'neptune']) {
      expect(shellRadiusFactor(planet(id))).toBeGreaterThan(1.002)
      expect(shellRadiusFactor(planet(id))).toBeLessThan(1.02)
    }
  })
})

describe("Earth's air seen from close by (low orbit)", () => {
  it('is a haze hugging the horizon: dense at the ground, thinning upward, nothing left at the shell’s top', async () => {
    const { limbOpacity } = await import('../src/atmosphereShell/atmosphereShell')
    expect(limbOpacity(0)).toBeGreaterThan(0.95)
    expect(limbOpacity(20)).toBeGreaterThan(0.2)
    expect(limbOpacity(40)).toBeLessThan(0.1)
    // At the shell's own edge, 100 km up, no edge to see.
    expect(limbOpacity(100)).toBeLessThan(0.001)
  })

  it('takes over from the far look within a few radii, the far look untouched beyond', async () => {
    const { nearAirWeight } = await import('../src/atmosphereShell/atmosphereShell')
    expect(nearAirWeight(6371 + 190, 6371)).toBe(1)
    expect(nearAirWeight(6371 * 4, 6371)).toBe(0)
  })
})
