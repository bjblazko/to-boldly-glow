import { describe, expect, it } from 'vitest'
import { RELIEF_SIZE, reliefHeights, TUNNEL_AROUND } from '../src/apollo/saturnVRelief'
import { HEIGHTS, SIVB_INTERSTAGE, TOTAL_HEIGHT } from '../src/apollo/saturnVProfile'

// The Saturn V's relief, laid as its paint is (one image round the rocket, nose at the top): 128 the
// skin, higher raised, lower sunk.
const { width, height } = RELIEF_SIZE
const heights = reliefHeights()
const row = (metres: number) => heights.subarray(Math.round((1 - metres / TOTAL_HEIGHT) * height) * width, Math.round((1 - metres / TOTAL_HEIGHT) * height) * width + width)

describe("the Saturn V's relief", () => {
  it('is one height per texel of the paint', () => {
    expect(heights.length).toBe(width * height)
  })

  it('has stringers running down the third stage’s aft skirt, close together all round', () => {
    const skirt = row(HEIGHTS.siiTop + SIVB_INTERSTAGE + 1.5)
    expect(Math.max(...skirt) - Math.min(...skirt)).toBeGreaterThan(60)
    let rises = 0
    for (let x = 1; x < width; x++) if (skirt[x - 1] < 140 && skirt[x] >= 140) rises++
    expect(rises).toBeGreaterThan(60)
  })

  it('is smooth on the third stage’s tank but for its tunnel, standing out along one side', () => {
    const tank = row(HEIGHTS.sivbTop - 7.1)
    const tunnel = Math.round(TUNNEL_AROUND * width)
    expect(tank[tunnel]).toBeGreaterThan(170)
    const away = [...tank].filter((_, x) => Math.abs(x - tunnel) > 40)
    expect(new Set(away)).toEqual(new Set([128]))
  })

  it('has the adapter’s four panels meeting in seams', () => {
    const sla = row(HEIGHTS.iuTop + 5)
    for (const quarter of [0, 1, 2, 3]) {
      const x = Math.round((quarter / 4) * width + width / 8)
      expect(Math.min(...sla.subarray(x - 3, x + 4))).toBeLessThan(100)
    }
  })
})
