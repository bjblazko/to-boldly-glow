import { vec3, type mat4 } from 'gl-matrix'
import { DOCKED_LM_Y } from '../../learn/apolloRoute/closeupChoreography'
import type { Vec3 } from '../../math/tuples'
import type { Apollo11Scene } from './apollo11Scene'
import { columbiaAttitude, eagleAttitude } from './craftAttitude'
import type { CraftCast } from './craftChoreography'
import { siteWest } from './siteGround'

// How Columbia and Eagle are turned at the scene's moment (model frame to the scene's), for the
// renderer and the shots alike: Eagle close by Columbia (the undocking, the last approach) is
// posed in Columbia's frame.
export function craftTurns(scene: Apollo11Scene, cast: CraftCast): { columbia: mat4 | null; eagle: mat4 | null } {
  const [motion, eagleMotion] = [scene.motion('columbia'), scene.motion('eagle')]
  const [columbiaKm, eagleKm] = [scene.craftKm('columbia'), scene.craftKm('eagle')]
  const motionAt = (get: number) => scene.motionAt('columbia', get)
  const columbia = motion ? columbiaAttitude({ get: scene.get, ...motion, toOther: toward(columbiaKm, eagleKm), motionAt }) : null
  if (!cast.eagle || !eagleMotion) return { columbia, eagle: null }
  // Coming down, on the ground and rising its front faces west, as it landed (not along its way).
  // Up to the turn toward Columbia after the ascent (craftAttitude.ts).
  const heading = scene.get < T(124, 40) ? (siteWest(scene) ?? undefined) : undefined
  const eagle = cast.eagle.frame === 'columbia' ? columbia : eagleAttitude({ get: scene.get, ...eagleMotion, toOther: toward(eagleKm, columbiaKm), heading })
  return { columbia, eagle }
}

const T = (hours: number, minutes: number, seconds = 0) => hours * 3600 + minutes * 60 + seconds


function toward(from: Vec3 | null, to: Vec3 | null): Vec3 | null {
  if (!from || !to) return null
  const d: Vec3 = [to[0] - from[0], to[1] - from[1], to[2] - from[2]]
  return Math.hypot(...d) > 1e-6 ? d : null
}

// Where Eagle is drawn and filmed (km from the scene's origin): on its path - in the last approach
// on Columbia's docking axis, its frame where the docked one's is, `gap` metres further out
// (craftChoreography.ts's approach).
export function eaglePlaceKm(scene: Apollo11Scene, cast: CraftCast, columbiaTurn: mat4 | null): Vec3 | null {
  const own = scene.craftKm('eagle')
  const approach = cast.eagle?.approach
  const columbia = scene.craftKm('columbia')
  if (!approach || !own || !columbia || !columbiaTurn) return own
  const out = vec3.transformMat4(vec3.create(), [0, DOCKED_LM_Y + approach.gap, 0], columbiaTurn)
  return [0, 1, 2].map((k) => own[k] + (columbia[k] + out[k] / 1000 - own[k]) * approach.onAxis) as Vec3
}

// A craft's place as it is drawn and filmed (Eagle's in the last approach on the docking axis).
export function craftPlaceKm(scene: Apollo11Scene, cast: CraftCast, turns: { columbia: mat4 | null }, craft: 'columbia' | 'eagle'): Vec3 | null {
  return craft === 'eagle' ? eaglePlaceKm(scene, cast, turns.columbia) : scene.craftKm('columbia')
}
