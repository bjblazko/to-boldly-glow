import { describe, expect, it } from 'vitest'
import { decodeHeightOver, decodeSlope, moonRelief, regionPixels } from '../src/apollo/moonMaps'

describe('the region of the Moon maps the tour uses', () => {
  it('cuts 70 by 22 degrees out of a whole-Moon map', () => {
    const p = regionPixels(36000, 18000)
    expect(p).toEqual({ left: 17000, top: 7800, width: 7000, height: 2200 })
  })
})

describe("the region's relief map (slopes and heights at LOLA's full 64 pixels a degree)", () => {
  // A 5 x 3 grid of half-metres: rising 237 m (474 half-metres) a pixel to the east, flat north-south.
  const width = 5
  const height = 3
  const raw = new Uint16Array(width * height).map((_, i) => 1000 + (i % width) * 474)
  // The coarse heights (the region's mesh): one level 400 m under the fine ones' first column.
  const coarse = { raw: new Uint16Array(4).fill(200), width: 2, height: 2 }
  const relief = moonRelief(raw, width, height, coarse)

  it("reads the slope east from the pixels either side (0.5 a pixel's width, ~474 m at the equator)", () => {
    const slope = decodeSlope(relief.rgb[(1 * width + 2) * 3])
    expect(slope).toBeCloseTo(237 / ((1_737_400 * Math.PI) / 180 / 64) / Math.cos((1 * Math.PI) / 180), 1)
    expect(decodeSlope(relief.rgb[(1 * width + 2) * 3 + 1])).toBeCloseTo(0, 2)
  })

  it('keeps in blue how far the ground stands over the coarse heights, 2 m a step from 128', () => {
    // 500 m against 100 m: 400 m over, 200 steps - more than the byte holds, so 255.
    expect(relief.rgb[2]).toBe(255)
    const flat = moonRelief(new Uint16Array(15).fill(220), width, height, coarse)
    expect(flat.rgb[2]).toBe(128 + 5)
    expect(decodeHeightOver(flat.rgb[2])).toBe(10)
  })
})
