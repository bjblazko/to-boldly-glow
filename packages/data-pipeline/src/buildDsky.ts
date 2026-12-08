import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { ModelDescription } from '../../app/src/spacecraft/modelFile'
import { DSKY_FACES, dskyFace, type DskyState } from './apollo/dskyFaces'
import { plateMesh } from './apollo/shapes'
import { assignAssemblies } from './spacecraft/assemblies'
import type { MeshPrimitive } from './spacecraft/glbMesh'
import { packModel } from './spacecraft/modelWriter'

// Builds the face laid over Eagle's DSKY in the Apollo 11 tour (apollo/dskyFaces.ts): one assembly
// per state, each a plate with its picture, in the lunar module's frame - over the upper half of the
// DSKY in NASSP's cockpit (measured there: 15 by 11 cm round x 0, 4.707 m up, z 1.494, tilted 45
// degrees up toward the crew), 3 mm in front of it. Writes packages/app/public/models/eagle/dsky.*
// and dsky/*.png. All own work.
//
// `npm run build-dsky`

const OUT = join(dirname(fileURLToPath(import.meta.url)), '../../app/public/models/eagle')
const MIDDLE = [0.0, 4.707, 1.4935]
const NORMAL = [0, Math.SQRT1_2, -Math.SQRT1_2]
// Across (the crew's left, +X, at the picture's left) and up the slope (the picture's top).
const ACROSS = [1, 0, 0]
const UP_SLOPE = [0, Math.SQRT1_2, Math.SQRT1_2]
const [HALF_W, HALF_H, LIFT] = [0.074, 0.0545, 0.003]

function face(state: DskyState): MeshPrimitive {
  const at = (a: number, b: number) => [0, 1, 2].map((k) => MIDDLE[k] + NORMAL[k] * LIFT + ACROSS[k] * a * HALF_W + UP_SLOPE[k] * b * HALF_H) as [number, number, number]
  const plate = plateMesh([at(1, 1), at(-1, 1), at(-1, -1), at(1, -1)], `dsky/${state}.png`, [0, 0])
  plate.uvs.set([0, 0, 1, 0, 1, 1, 0, 1])
  return plate
}

async function main(): Promise<void> {
  mkdirSync(join(OUT, 'dsky'), { recursive: true })
  const states = Object.keys(DSKY_FACES) as DskyState[]
  const { binary, description } = packModel(assignAssemblies(new Map(states.map((state) => [state, [face(state)]])), states))
  const full: ModelDescription = { ...description, assemblies: states.map((id) => ({ id, explode: [0, 0, 0] })), anchors: {} }
  writeFileSync(join(OUT, 'dsky.bin'), binary)
  writeFileSync(join(OUT, 'dsky.json'), JSON.stringify(full, null, 1) + '\n')
  for (const state of states) writeFileSync(join(OUT, 'dsky', `${state}.png`), await dskyFace(DSKY_FACES[state]))
  console.log(`dsky: ${states.length} faces`)
}

await main()
