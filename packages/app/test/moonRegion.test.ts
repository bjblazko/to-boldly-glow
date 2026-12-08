import { describe, expect, it } from 'vitest'
import { moonRegion } from '../src/missions/apollo11/moonRegion'

describe("the region of the Moon under the tour's lunar orbit", () => {
  const region = { bounds: { west: -10, east: 60, south: -10, north: 12 }, heights: { width: 71, height: 23 }, colour: { file: 'moon-region.jpg' } }
  // Flat at the mean radius (1737.4 km = 1727.4 + 20000 half-metres).
  const raw = new Uint16Array(71 * 23).fill(20_000)
  const model = moonRegion(region, raw, { latitude: 0.674, longitude: 23.47, radius: 45_000 })

  it('lies at its true heights round the region’s middle, its normals up', () => {
    const v = model.vertices
    const i = (11 * 71 + 35) * 9
    const [x, y, z] = [v[i], v[i + 1], v[i + 2]]
    expect(Math.hypot(x, y, z)).toBeLessThan(1_000)
    const up = [v[i + 3], v[i + 4], v[i + 5]]
    expect(Math.hypot(...up)).toBeCloseTo(1, 6)
  })

  it('leaves out its cells round the site, where the ground cap lies', () => {
    const cells = 70 * 22 * 6
    expect(model.indices.length).toBeLessThan(cells)
    expect(model.indices.length).toBeGreaterThan(cells * 0.9)
  })

  it('faces up (wound counter-clockwise seen from above)', () => {
    const v = model.vertices
    const at = (k: number) => [v[k * 9], v[k * 9 + 1], v[k * 9 + 2]]
    const [a, b, c] = [...model.indices.slice(0, 3)].map(at)
    const n = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])]
    const k = model.indices[0] * 9
    expect(n[0] * v[k + 3] + n[1] * v[k + 4] + n[2] * v[k + 5]).toBeGreaterThan(0)
  })
})

describe("the region's height data as shipped", () => {
  it('holds one height a point, the ground round the site within a few km of the mean radius', async () => {
    const { readFileSync } = await import('node:fs')
    const dir = new URL('../public/data/apollo11/', import.meta.url)
    const description = JSON.parse(readFileSync(new URL('moon-region.json', dir), 'utf8')) as { heights: { width: number; height: number } }
    const bytes = readFileSync(new URL('moon-region-heights.bin', dir))
    const raw = new Uint16Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength))
    expect(raw.length).toBe(description.heights.width * description.heights.height)
    const radii = Array.from(raw, (v) => 1727.4 + v / 2000)
    expect(Math.min(...radii)).toBeGreaterThan(1731)
    expect(Math.max(...radii)).toBeLessThan(1743)
    // Relief: highlands, maria and craters, some kilometres between them.
    expect(Math.max(...radii) - Math.min(...radii)).toBeGreaterThan(2)
  })
})

describe("the region's coarse heights for the relief's shadows", () => {
  it('holds metres over the lowest point as half floats, to within a few metres', async () => {
    const { coarseHeights } = await import('../src/missions/apollo11/moonRegion')
    const raw = new Uint16Array([16000, 17000, 30000, 16001])
    const { halves, lowestM } = coarseHeights(raw)
    expect(lowestM).toBe(8000)
    const back = Array.from(halves, (h) => {
      const exponent = (h >> 10) & 0x1f
      return exponent === 0 ? 0 : 2 ** (exponent - 15) * (1 + (h & 0x3ff) / 1024)
    })
    expect(back[0]).toBe(0)
    expect(back[1]).toBeCloseTo(500, 0)
    expect(Math.abs(back[2] - 7000)).toBeLessThan(4)
    expect(back[3]).toBeCloseTo(0.5, 2)
  })
})
