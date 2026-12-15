import { describe, expect, it } from 'vitest'
import { hingeMatrix } from '../../app/src/spacecraft/modelHinge'
import { SLA_ASSEMBLIES, slaAssemblies, slaParts, SLA_SPLIT } from '../src/apollo/slaPanels'
import { HEIGHTS, SHELLS } from '../src/apollo/saturnVProfile'

const apply = (m: Float32Array, p: number[]) => [0, 1, 2].map((r) => m[r * 4] * p[0] + m[r * 4 + 1] * p[1] + m[r * 4 + 2] * p[2] + m[r * 4 + 3])

describe("the adapter's panels", () => {
  const parts = slaParts()
  const assemblies = slaAssemblies()

  it('is the fixed ring at the bottom and four panels above it, as the Saturn V draws the adapter', () => {
    expect(SLA_ASSEMBLIES).toEqual(['ring', 'panel0', 'panel1', 'panel2', 'panel3'])
    const heights = [...parts.values()].flat().flatMap((primitive) => Array.from(primitive.positions).filter((_, i) => i % 3 === 1))
    expect(Math.min(...heights)).toBeCloseTo(HEIGHTS.iuTop, 3)
    expect(Math.max(...heights)).toBeCloseTo(HEIGHTS.slaTop, 3)
    expect(SHELLS.sla[0][1]).toBe(HEIGHTS.iuTop)
  })

  it('each panel a quarter round, between the seams the paint and relief draw (45 degrees off the axes)', () => {
    for (const [index, id] of ['panel0', 'panel1', 'panel2', 'panel3'].entries()) {
      const xz = [...parts.get(id as never)!].flatMap((primitive) => Array.from({ length: primitive.positions.length / 3 }, (_, i) => [primitive.positions[i * 3], primitive.positions[i * 3 + 2]]))
      const angles = xz.map(([x, z]) => Math.atan2(z, x))
      const middle = (index * Math.PI) / 2
      for (const angle of angles) expect(Math.abs(Math.atan2(Math.sin(angle - middle), Math.cos(angle - middle)))).toBeLessThanOrEqual(Math.PI / 4 + 1e-6)
    }
  })

  it('a panel opened swings out about its bottom edge: its top moves away from the axis, its foot stays', () => {
    const panel = assemblies.find((assembly) => assembly.id === 'panel0')!
    const opened = hingeMatrix(panel.hinge, 1)
    const radiusAt = (h: number) => SHELLS.sla[0][0] + ((SHELLS.sla[1][0] - SHELLS.sla[0][0]) * (h - HEIGHTS.iuTop)) / (HEIGHTS.slaTop - HEIGHTS.iuTop)
    const top = apply(opened, [radiusAt(HEIGHTS.slaTop), HEIGHTS.slaTop, 0])
    const foot = apply(opened, [radiusAt(SLA_SPLIT), SLA_SPLIT, 0])
    expect(Math.hypot(top[0], top[2])).toBeGreaterThan(radiusAt(HEIGHTS.slaTop) + 2)
    expect(foot.map((v, k) => v - [radiusAt(SLA_SPLIT), SLA_SPLIT, 0][k]).every((d) => Math.abs(d) < 1e-6)).toBe(true)
  })

  it('throws the panels outward, the ring stays', () => {
    const [ring, ...panels] = assemblies
    expect(ring.explode).toEqual([0, 0, 0])
    for (const [index, panel] of panels.entries()) {
      const out = [Math.cos((index * Math.PI) / 2), Math.sin((index * Math.PI) / 2)]
      expect(panel.explode[0] * out[0] + panel.explode[2] * out[1]).toBeGreaterThan(0.9)
    }
  })
})
