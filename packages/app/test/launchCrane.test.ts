import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { craneVertices, withCraneAside } from '../src/missions/apollo11/launchCrane'
import { readModelBinary, type ModelDescription } from '../src/spacecraft/modelFile'
import { hingeMatrix } from '../src/spacecraft/modelHinge'

function launcher() {
  const dir = 'public/models/launcher/'
  const description = JSON.parse(readFileSync(dir + 'launcher.json', 'utf8')) as ModelDescription
  const binary = readFileSync(dir + 'launcher.bin')
  return readModelBinary(description, binary.buffer.slice(binary.byteOffset, binary.byteOffset + binary.byteLength))
}

// The launcher's parts (but the rocket) within `radius` of the rocket's axis above its deck, folded
// as at liftoff.
function inTheWay(model: ReturnType<typeof launcher>, radius: number): string[] {
  const ids = model.description.assemblies.map((a) => a.id)
  const found = new Set<string>()
  const v = model.vertices
  // Only corners of triangles: the model holds a few vertices no triangle uses.
  for (const index of new Set(model.indices)) {
    const i = index * 9
    const a = v[i + 8]
    if (ids[a] === 'rocket' || ids[a] === 'person') continue
    const m = hingeMatrix(model.description.assemblies[a].hinge, 1)
    const [x, y, z] = [0, 4, 8].map((r) => m[r] * v[i] + m[r + 1] * v[i + 1] + m[r + 2] * v[i + 2] + m[r + 3])
    if (y > 12 && Math.hypot(x, z) < radius) found.add(ids[a])
  }
  return [...found]
}

describe("the launcher's crane at the launch", () => {
  const model = launcher()

  it('is found whole: its jib, counter-jib, mast and ring, nothing of the tower below it, no triangle torn', () => {
    const crane = craneVertices(model)
    const ys = [...crane].map((i) => model.vertices[i * 9 + 1])
    expect(crane.size).toBeGreaterThan(1000)
    expect(Math.min(...ys)).toBeGreaterThan(118)
    let torn = 0
    for (let t = 0; t < model.indices.length; t += 3) {
      const inCrane = [0, 1, 2].filter((k) => crane.has(model.indices[t + k])).length
      if (inCrane > 0 && inCrane < 3) torn++
    }
    expect(torn).toBe(0)
  }, 30_000)

  it('is turned aside, leaving the rocket a clear way up', () => {
    expect(inTheWay(model, 5.3)).toEqual(['tower'])
    expect(inTheWay({ ...model, ...withCraneAside(model) }, 5.3)).toEqual([])
  }, 30_000)
})
