import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { HOODS, withHoodsHinged } from '../src/missions/apollo11/launchHoldDown'
import { readModelBinary, type ModelDescription } from '../src/spacecraft/modelFile'
import { hingeMatrix } from '../src/spacecraft/modelHinge'

function launcher() {
  const dir = 'public/models/launcher/'
  const description = JSON.parse(readFileSync(dir + 'launcher.json', 'utf8')) as ModelDescription
  const binary = readFileSync(dir + 'launcher.bin')
  return withHoodsHinged(readModelBinary(description, binary.buffer.slice(binary.byteOffset, binary.byteOffset + binary.byteLength)))
}

describe("the hold-down arms' hoods", () => {
  const model = launcher()
  const ids = model.description.assemblies.map((a) => a.id)
  const v = model.vertices

  it('are four parts, none torn from its arm', () => {
    const hood = new Set(HOODS.map((id) => ids.indexOf(id)))
    const counts = HOODS.map((id) => [...new Set(model.indices)].filter((i) => v[i * 9 + 8] === ids.indexOf(id)).length)
    for (const count of counts) expect(count).toBeGreaterThan(100)
    // Each hood its own pieces only - nothing of the railings and struts beside the arms.
    for (const id of HOODS) {
      const corners = [...new Set(model.indices)].filter((i) => v[i * 9 + 8] === ids.indexOf(id))
      for (const i of corners) expect(Math.hypot(v[i * 9], v[i * 9 + 2])).toBeLessThan(7.8)
    }
    let torn = 0
    for (let t = 0; t < model.indices.length; t += 3) {
      const parts = [0, 1, 2].map((k) => v[model.indices[t + k] * 9 + 8])
      if (parts.some((p) => hood.has(p)) && new Set(parts).size > 1) torn++
    }
    expect(torn).toBe(0)
  }, 30_000)

  it('swing up and away from the rocket', () => {
    const index = ids.indexOf('hood1')
    const m = hingeMatrix(model.description.assemblies[index].hinge, 1)
    // The hood's end at the rocket: 4.8 m out along +x, 10.6 m up.
    const p = [4.8, 10.6, 0]
    const moved = [0, 1, 2].map((r) => m[r * 4] * p[0] + m[r * 4 + 1] * p[1] + m[r * 4 + 2] * p[2] + m[r * 4 + 3])
    expect(moved[1]).toBeGreaterThan(12)
    expect(moved[0]).toBeGreaterThan(4.8)
  })
})
