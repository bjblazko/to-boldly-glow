import { mat4, vec3 } from 'gl-matrix'
import { actorMatrix, type ActorPose } from '../../learn/apolloRoute/closeupChoreography'
import type { Vec3 } from '../../math/tuples'
import type { Plume } from './enginePlume'
import { TOWER_JETTISON } from './launchCast'

// The escape tower's own fire as it is cast off (3:17.9): not its big escape motor - that fires only
// in an abort - but the small tower jettison motor at the escape motor's top, its two nozzles canted
// out to either side, burning for about a second (the Apollo Operations Handbook's figure; its
// places on our model and the cant APPROX). Solid fuel, burning in near vacuum 90 km up: a white-hot,
// orange-edged flare. Drawn on the falling tower (launchCast.ts's actor), in Columbia's frame.

const BURN_SECONDS = 1.0
const RAMP_SECONDS = 0.08
// The nozzles' exits on the Saturn V's model (m: its escape motor's top, beside its axis).
const NOZZLE_Y = 108.6
const NOZZLE_OUT = 0.36
const CANT = (35 * Math.PI) / 180
const FLARE = { radius: 0.5, length: 11, color: [1, 0.78, 0.45] as Vec3, glow: 3 }

const isTower = (actor: ActorPose) => actor.visibility?.les === 1 && actor.visibility.cm === 0

// The tower jettison motor's two plumes at a mission time (none outside its burn), in camera-relative
// metres; `columbia`: Columbia's frame there.
export function towerJettisonPlumes(get: number, dropped: readonly ActorPose[], columbia: mat4): Plume[] {
  const t = get - TOWER_JETTISON
  const tower = dropped.find(isTower)
  if (!tower || t < 0 || t > BURN_SECONDS) return []
  const strength = Math.min(1, t / RAMP_SECONDS, (BURN_SECONDS - t) / RAMP_SECONDS) * FLARE.glow
  const frame = mat4.multiply(mat4.create(), columbia, actorMatrix(tower))
  return [1, -1].map((side): Plume => {
    const exit = vec3.transformMat4(vec3.create(), [side * NOZZLE_OUT, NOZZLE_Y, 0], frame)
    const way = vec3.transformMat4(vec3.create(), [side * Math.sin(CANT), -Math.cos(CANT), 0], frame)
    vec3.sub(way, way, vec3.transformMat4(vec3.create(), [0, 0, 0], frame))
    vec3.normalize(way, way)
    return { exit: [exit[0], exit[1], exit[2]], way: [way[0], way[1], way[2]], radius: FLARE.radius, length: FLARE.length, color: FLARE.color, strength }
  })
}
