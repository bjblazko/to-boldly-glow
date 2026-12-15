import { mat4, vec3 } from 'gl-matrix'
import { actorMatrix, type ActorPose } from '../../learn/apolloRoute/closeupChoreography'
import type { Vec3 } from '../../math/tuples'
import type { Apollo11Scene } from './apollo11Scene'
import { craftAt, type CraftCast } from './craftChoreography'
import { frameAt } from './craftPlacement'
import { craftPlaceKm, craftTurns } from './craftTurns'
import type { Plume } from './enginePlume'
import { firing, pushAt, type RcsCraft, type Relative } from './rcsThrusters'

// The thrusters' puffs in the picture (camera-relative metres): Columbia's while it pulls away from
// the third stage, turns round and comes back for Eagle; Eagle's as it backs off and turns round
// after the undocking - each moving against what it left (rcsThrusters.ts).

// Larger and brighter than the real ones (a few centimetres across): seen at all from tens of metres.
const PUFF = { radius: 0.3, length: 5, color: [1, 0.93, 0.82] as Vec3, strength: 1.4 }
const OUT_OF_NOZZLE = 0.12

const csmOf = (cast: CraftCast) => cast.columbia.find((actor) => actor.model === 'csm') ?? null
const stageOf = (cast: CraftCast) => cast.columbia.find((actor) => actor.model === 'saturnV') ?? null
const undocked = (cast: CraftCast) => (cast.eagle?.frame === 'columbia' && !cast.eagle.approach ? cast.eagle.pose : null)

// Columbia against the third stage, Eagle against Columbia (which sits at its frame's origin).
const columbiaMoving: Relative = (get) => {
  const cast = craftAt(get)
  const [csm, stage] = [csmOf(cast), stageOf(cast)]
  return csm && stage ? mat4.multiply(mat4.create(), mat4.invert(mat4.create(), actorMatrix(stage)) ?? mat4.create(), actorMatrix(csm)) : null
}
const eagleMoving: Relative = (get) => {
  const pose = undocked(craftAt(get))
  return pose ? actorMatrix(pose) : null
}

function puffs(craft: RcsCraft, world: mat4, relative: Relative, get: number): Plume[] {
  return firing(craft, pushAt(relative, get)).map((nozzle) => {
    const exit = vec3.transformMat4(vec3.create(), nozzle.at.map((v, k) => v + nozzle.way[k] * OUT_OF_NOZZLE), world)
    const way = vec3.normalize(vec3.create(), vec3.transformMat3(vec3.create(), nozzle.way, mat3Of(world)))
    return { ...PUFF, exit: [exit[0], exit[1], exit[2]], way: [way[0], way[1], way[2]] }
  })
}

const mat3Of = (m: mat4) => {
  const out = new Float32Array(9)
  out.set([m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10]])
  return out
}

const placedOn = (frame: mat4 | null, actor: ActorPose | null) => (frame && actor ? mat4.multiply(mat4.create(), frame, actorMatrix(actor)) : null)

export function puffsAt(scene: Apollo11Scene, cameraKm: Vec3): Plume[] {
  const cast = craftAt(scene.get)
  const turns = craftTurns(scene, cast)
  const frameOf = (craft: 'columbia' | 'eagle') => {
    const turn = turns[craft]
    return turn ? frameAt(craftPlaceKm(scene, cast, turns, craft), cameraKm, turn) : null
  }
  const columbia = stageOf(cast) ? placedOn(frameOf('columbia'), csmOf(cast)) : null
  const eagle = placedOn(frameOf('eagle'), undocked(cast))
  return [...(columbia ? puffs('csm', columbia, columbiaMoving, scene.get) : []), ...(eagle ? puffs('lm', eagle, eagleMoving, scene.get) : [])]
}
