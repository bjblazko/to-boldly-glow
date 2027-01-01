import { mat4 } from 'gl-matrix'
import { actorMatrix, partOffset, STACK_BASE_Y, type ActorModel, type ActorPose } from '../../app/src/learn/apolloRoute/closeupChoreography'
import type { Apollo11Scene } from '../../app/src/missions/apollo11/apollo11Scene'
import { craftAt } from '../../app/src/missions/apollo11/craftChoreography'
import { frameAt, placed } from '../../app/src/missions/apollo11/craftPlacement'
import { craftPlaceKm, craftTurns } from '../../app/src/missions/apollo11/craftTurns'
import { BURNS, NOZZLES } from '../../app/src/missions/apollo11/engineBurns'
import type { ModelData } from '../../app/src/spacecraft/modelFile'
import { hingeMatrix } from '../../app/src/spacecraft/modelHinge'
import { ASSETS, model, saveJson } from './assets'
import { GlbScene, partsOf } from './glb'
import { AWAY, clipName, FLIGHT, type Take } from './takes'

// Who flies at the Apollo tour's stations in space, moved as the web app moves them
// (craftChoreography.ts): every part of the Saturn V, Columbia and Eagle a node, in Columbia's frame
// (+Y her nose) - or, `held` by the third stage, in the stack's.

const FRAMES_A_SECOND = 4
const MODELS: Record<ActorModel, { file: string; prefix: string; without: string[] }> = {
  saturnV: { file: 'saturnV/saturnV', prefix: 'sat-', without: ['cm', 'sm', 'lm', 'person', 'sivbInside', 'siiInside', 'sicInside'] },
  csm: { file: 'columbia/csm', prefix: 'csm-', without: ['smInside', 'person'] },
  lm: { file: 'eagle/lm', prefix: '', without: ['descentInside', 'ascentInside', 'person'] },
  sla: { file: 'saturnV/slaPanels', prefix: 'sat-', without: [] },
}

interface Part {
  model: ActorModel
  from: ModelData
  assembly: number
}

const PARTS: Part[] = (Object.keys(MODELS) as ActorModel[]).flatMap((name) => {
  const from = model(MODELS[name].file)
  return from.description.assemblies.flatMap(({ id }, assembly) => (MODELS[name].without.includes(id) ? [] : [{ model: name, from, assembly }]))
})

type Moved = { actor: ActorPose; frame: mat4 }

// Everyone out at a moment, each with its frame in Columbia's.
function castAt(scene: Apollo11Scene, get: number, held: boolean): Moved[] {
  scene.setMoment(get, 'columbia')
  const cast = craftAt(get)
  const turns = craftTurns(scene, cast)
  // Metres from Columbia herself: from Earth's middle a matrix (32 bits) would be off by metres.
  const origin = craftPlaceKm(scene, cast, turns, 'columbia')
  const columbia = origin && turns.columbia && frameAt(origin, origin, turns.columbia)
  if (!origin || !columbia) throw new Error(`no Columbia at ${get}`)
  const inverse = mat4.invert(mat4.create(), columbia)!
  const stage = cast.columbia.find((actor) => actor.model === 'saturnV')
  const shift = mat4.fromTranslation(mat4.create(), [0, held && stage ? STACK_BASE_Y - stage.translation[1] : 0, 0])
  return placed(scene, cast, origin)
    .filter(({ slot }) => slot !== 'site')
    .map(({ actor, world }) => ({ actor, frame: mat4.multiply(mat4.create(), shift, mat4.multiply(mat4.create(), inverse, world)) }))
}

function partMatrix({ actor, frame }: Moved, part: Part): mat4 {
  const { id, explode, hinge } = part.from.description.assemblies[part.assembly]
  const offset = part.model === 'sla' ? explode : partOffset(part.model, id)
  const m = mat4.multiply(mat4.create(), frame, actorMatrix(actor))
  mat4.translate(m, m, offset.map((value) => value * actor.explode) as [number, number, number])
  const h = hingeMatrix(hinge, actor.fold)
  return mat4.multiply(m, m, mat4.fromValues(h[0], h[4], h[8], 0, h[1], h[5], h[9], 0, h[2], h[6], h[10], 0, h[3], h[7], h[11], 1))
}

// Where a part is among the cast - the same model may be out more than once, in pieces -, or away.
function poseOf(cast: Moved[], part: Part): mat4 {
  const id = part.from.description.assemblies[part.assembly].id
  const shown = cast.find(({ actor }) => actor.model === part.model && (actor.visibility[id] ?? 1) > 0.5)
  return shown ? partMatrix(shown, part) : AWAY
}

const framesOf = ({ from, to, rate = 1 }: Take) => {
  const count = Math.round(((to - from) / rate) * FRAMES_A_SECOND)
  return Array.from({ length: count + 1 }, (_, i) => ((to - from) * i) / count)
}

export async function exportOrbitCast(scene: Apollo11Scene): Promise<void> {
  const out = new GlbScene()
  const nodes = PARTS.map((part) => out.add(`${part.model}-${part.from.description.assemblies[part.assembly].id}`, partsOf(part.from, (a) => a === part.assembly).map((one) => ({ ...one, material: MODELS[part.model].prefix + one.material }))))
  for (const [station, takes] of Object.entries(FLIGHT)) {
    for (const take of takes) {
      const times = framesOf(take)
      const casts = times.map((time) => castAt(scene, take.from + time, station === 'docking'))
      out.animate(clipName(take), nodes, times, (frame, node) => poseOf(casts[frame], PARTS[node]))
    }
  }
  await out.write(`${ASSETS}orbit-cast.glb`, { ratio: 0.5, error: 0.0015 })
  const seen = BURNS.filter((burn) => Object.values(FLIGHT).flat().some(({ from, to }) => burn.from < to && burn.to > from))
  saveJson('burns.json', seen.map(({ engine, from, to }) => ({ from, to, ...NOZZLES[engine], exits: NOZZLES[engine].exits ?? [NOZZLES[engine].exit] })))
}
