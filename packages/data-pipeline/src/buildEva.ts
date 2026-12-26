import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { ModelDescription } from '../../app/src/spacecraft/modelFile'
import { BONES } from '../../app/src/missions/apollo11/evaBones'
import { astronautParts } from './apollo/eva/astronaut'
import { evaItems, FLAG_TEXTURE, ITEMS } from './apollo/eva/evaItems'
import { EVA_PALETTE, EVA_PALETTE_TEXTURE } from './apollo/eva/evaPalette'
import { flagTexture } from './apollo/eva/flagTexture'
import { paletteTexture } from './apollo/palette'
import { assemblyAnchors, assignAssemblies } from './spacecraft/assemblies'
import type { MeshPrimitive } from './spacecraft/glbMesh'
import { packModel } from './spacecraft/modelWriter'

// Builds the Apollo 11 tour's moonwalk: the astronaut (one assembly per bone, moved by the app) and the
// things set up on the ground (one assembly each), with their palette, the flag and the colour of
// the boot prints. Writes
// packages/app/public/models/eva/. All own work.
//
// `npm run build-eva`

const OUT = join(dirname(fileURLToPath(import.meta.url)), '../../app/public/models/eva')

function write<Part extends string>(name: string, parts: Map<Part, MeshPrimitive[]>, order: readonly Part[]): void {
  const { binary, description } = packModel(assignAssemblies(parts, order))
  const full: ModelDescription = { ...description, assemblies: order.map((id) => ({ id, explode: [0, 0, 0] })), anchors: assemblyAnchors(parts, () => false) }
  writeFileSync(join(OUT, `${name}.bin`), binary)
  writeFileSync(join(OUT, `${name}.json`), JSON.stringify(full, null, 1) + '\n')
  console.log(`${name}: ${description.vertexCount} vertices, ${description.indexCount / 3} triangles`)
}

async function main(): Promise<void> {
  mkdirSync(OUT, { recursive: true })
  write('astronaut', astronautParts(), BONES)
  write('items', evaItems(), ITEMS)
  writeFileSync(join(OUT, EVA_PALETTE_TEXTURE), await paletteTexture(EVA_PALETTE))
  writeFileSync(join(OUT, FLAG_TEXTURE), await flagTexture())
  // Trodden regolith: the boot prints (the tour lays them out), darker than the ground round them.
  writeFileSync(join(OUT, 'footprint.png'), await paletteTexture([[66, 64, 60]]))
}

await main()
