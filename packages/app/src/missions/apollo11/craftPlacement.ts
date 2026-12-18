import { mat4, vec3 } from 'gl-matrix'
import type { ActorPose } from '../../learn/apolloRoute/closeupChoreography'
import type { Lamp } from '../../spacecraft/modelRenderer'
import type { Vec3 } from '../../math/tuples'
import type { Apollo11Scene, Craft } from './apollo11Scene'
import { craftAt, type CraftCast } from './craftChoreography'
import { eagleAttitude } from './craftAttitude'
import { craftPlaceKm, craftTurns, type CraftTurns } from './craftTurns'
import { towerJettisonPlumes } from './launchPlumes'
import { stagingPlumes } from './launchPyro'
import { burnsAt, NOZZLES } from './engineBurns'
import type { Plume } from './enginePlume'
import { siteWest } from './siteGround'

// Where the craft and their burning engines are for the metre pass (camera-relative metres): each
// craft at its place, turned as it flew; the descent stage left at the site.

// The spare Saturn Vs: the parts falling away on the climb (launchCast.ts); and the pad.
export const DROPPED_SLOTS = ['dropped0', 'dropped1', 'dropped2', 'dropped3'] as const
export type Slot = 'saturnV' | 'csm' | 'lm' | 'sla' | 'eagle' | 'site' | 'ground' | 'pad' | (typeof DROPPED_SLOTS)[number]
export interface Placed {
  slot: Slot
  actor: ActorPose
  // Model frame to camera-relative metres.
  world: mat4
}

// A moment Eagle stood on the Moon (GET, s).
const ON_THE_GROUND = 110 * 3600

// Each craft's frame: at its place (camera-relative, metres) turned by its attitude.
export function frameAt(km: Vec3 | null, cameraKm: Vec3, turn: mat4): mat4 | null {
  if (!km) return null
  const m = mat4.fromTranslation(mat4.create(), [(km[0] - cameraKm[0]) * 1000, (km[1] - cameraKm[1]) * 1000, (km[2] - cameraKm[2]) * 1000])
  return mat4.multiply(m, m, turn)
}

// The Saturn V's parts falling away, each in a spare slot, in Columbia's frame.
function droppedPlaced(cast: CraftCast, columbia: mat4): Placed[] {
  return (cast.dropped ?? []).slice(0, DROPPED_SLOTS.length).map((actor, i) => ({ slot: DROPPED_SLOTS[i], actor, world: columbia }))
}

export function placed(scene: Apollo11Scene, cast: CraftCast, cameraKm: Vec3): Placed[] {
  const turns = craftTurns(scene, cast)
  const out: Placed[] = []
  const placeOf = (craft: Craft) => craftPlaceKm(scene, cast, turns, craft)
  const columbia = turns.columbia ? frameAt(placeOf('columbia'), cameraKm, turns.columbia) : null
  if (columbia) out.push(...cast.columbia.map((actor) => ({ slot: actor.model, actor, world: columbia })), ...droppedPlaced(cast, columbia))
  const eagle = cast.eagle && turns.eagle ? frameAt(placeOf('eagle'), cameraKm, turns.eagle) : null
  if (cast.eagle && eagle) out.push({ slot: 'eagle', actor: cast.eagle.pose, world: eagle })
  return out.concat(siteStage(scene, cast, cameraKm))
}

// The engines burning now, in camera-relative metres: each nozzle on its craft as that is placed
// and turned (the J-2 only while the third stage is still on).
// The burning engines' plumes alone (no staging fireworks): what the tour's sound hears.
export function enginePlumesAt(scene: Apollo11Scene, cameraKm: Vec3): Plume[] {
  const cast = craftAt(scene.get)
  return enginePlumes(scene, cast, craftTurns(scene, cast), cameraKm)
}

export function plumesAt(scene: Apollo11Scene, cameraKm: Vec3): Plume[] {
  const cast = craftAt(scene.get)
  const turns = craftTurns(scene, cast)
  return [...enginePlumes(scene, cast, turns, cameraKm), ...castOffPlumes(scene, cast, turns, cameraKm)]
}

// The staging's fireworks and the escape tower's jettison motor (launchPyro.ts, launchPlumes.ts).
function castOffPlumes(scene: Apollo11Scene, cast: CraftCast, turns: CraftTurns, cameraKm: Vec3): Plume[] {
  const columbia = cast.dropped && turns.columbia ? frameAt(craftPlaceKm(scene, cast, turns, 'columbia'), cameraKm, turns.columbia) : null
  return columbia ? [...towerJettisonPlumes(scene.get, cast.dropped!, columbia), ...stagingPlumes(scene.get, cast.dropped!, columbia)] : []
}

function enginePlumes(scene: Apollo11Scene, cast: CraftCast, turns: CraftTurns, cameraKm: Vec3): Plume[] {
  return burnsAt(scene.get).flatMap(({ engine, strength }) => {
    const nozzle = NOZZLES[engine]
    const turn = turns[nozzle.craft]
    if (!turn || (engine === 'j2' && !cast.columbia.some((actor) => actor.model === 'saturnV'))) return []
    const frame = frameAt(craftPlaceKm(scene, cast, turns, nozzle.craft), cameraKm, turn)
    if (!frame) return []
    const way = vec3.normalize(vec3.create(), vec3.transformMat4(vec3.create(), [0, -1, 0], turn))
    return (nozzle.exits ?? [nozzle.exit]).map((point): Plume => {
      const exit = vec3.transformMat4(vec3.create(), point, frame)
      return { exit: [exit[0], exit[1], exit[2]], way: [way[0], way[1], way[2]], radius: nozzle.radius, length: nozzle.length, color: nozzle.color, strength: strength * (nozzle.glow ?? 1) }
    })
  })
}

// An engine's light on its own craft: a lamp just behind the exit, warm and strong.
const PLUME_LAMP = 260
export function plumeLamp(plume: Plume): Lamp {
  const place: Vec3 = [0, 1, 2].map((k) => plume.exit[k] + plume.way[k] * plume.radius * 1.5) as Vec3
  // An engine lights its surroundings as one does in vacuum, however bright its flame is drawn.
  return { place, reach: 80, color: plume.color.map((c) => c * PLUME_LAMP * Math.min(plume.strength, 1)) as Vec3 }
}

// The descent stage stands where Eagle landed, upright on the ground.
function siteStage(scene: Apollo11Scene, cast: CraftCast, cameraKm: Vec3): Placed[] {
  if (!cast.site) return []
  const site = scene.siteKm()
  if (!site) return []
  const up = scene.moonUpAt(site)
  const m = mat4.fromTranslation(mat4.create(), [(site[0] - cameraKm[0]) * 1000, (site[1] - cameraKm[1]) * 1000, (site[2] - cameraKm[2]) * 1000])
  // Upright as Eagle stood on the ground (its attitude at a moment there), its ladder to the west.
  mat4.multiply(m, m, eagleAttitude({ get: ON_THE_GROUND, velocity: siteWest(scene) ?? [1, 0, 0], up, toOther: null, altitudeKm: 0 }))
  return [{ slot: 'site', actor: cast.site, world: m }]
}
