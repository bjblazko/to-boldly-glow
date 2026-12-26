import { mat4, vec3 } from 'gl-matrix'
import { describe, expect, it } from 'vitest'
import { tourRoom } from '../src/learn/lessonFrame'
import { actorMatrix } from '../src/learn/apolloRoute/closeupChoreography'
import { tourCamera, type ShotMemory } from '../src/missions/apollo11/apollo11Camera'
import { Apollo11Clock } from '../src/missions/apollo11/apollo11Clock'
import { Apollo11Scene } from '../src/missions/apollo11/apollo11Scene'
import { APOLLO11_STATIONS } from '../src/missions/apollo11/apollo11Stations'
import { screenPoint } from '../src/missions/apollo11/composition'
import { craftAt } from '../src/missions/apollo11/craftChoreography'
import { craftPlaceKm, craftTurns } from '../src/missions/apollo11/craftTurns'
import type { Vec3 } from '../src/math/tuples'
import { realApollo11Trajectory } from './support/apollo11Files'

// The models as round shapes along their axes (m, their own frames: public/models/*/<name>.json):
// heights and radii - Columbia's service and command modules, Eagle from its footpads to its top.
const OUTLINES: Record<string, [number, number][]> = {
  csm: [[0, 1.96], [10.39, 0.3], [7.4, 1.96]],
  lm: [[-1.6, 4.84], [7.07, 2.2], [3, 2.6]],
}

const CM_SM_SEPARATION = 194 * 3600 + 49 * 60 + 12.7

function corners([min, max]: [Vec3, Vec3]): Vec3[] {
  return [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [i & 1 ? max[0] : min[0], i & 2 ? max[1] : min[1], i & 4 ? max[2] : min[2]])
}

// Points round each of the outline's rings.
function rings(outline: [number, number][]): Vec3[] {
  return outline.flatMap(([y, r]) => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [r * Math.cos((i * Math.PI) / 4), y, r * Math.sin((i * Math.PI) / 4)] as Vec3))
}

// Every corner of the shot's craft (km), as the renderer places it: Eagle docked is Columbia's.
function drawnCorners(scene: Apollo11Scene, subject: 'columbia' | 'eagle'): Vec3[] {
  const cast = craftAt(scene.get)
  const turns = craftTurns(scene, cast)
  const placed = subject === 'eagle' && cast.eagle
    ? [{ actor: cast.eagle.pose, at: craftPlaceKm(scene, cast, turns, 'eagle'), turn: turns.eagle }]
    : cast.columbia.map((actor) => ({ actor, at: scene.craftKm('columbia'), turn: turns.columbia }))
  return placed.flatMap(({ actor, at, turn }) => {
    const outline = OUTLINES[actor.model]
    // A part cast off and drifting away (the ascent stage after the docking) leaves the picture.
    if (!outline || !at || !turn || Math.hypot(...actor.translation) > 20) return []
    const world = mat4.multiply(mat4.create(), turn, actorMatrix(actor))
    return rings(outline).map((corner) => {
      const m = vec3.transformMat4(vec3.create(), corner, world)
      return [at[0] + m[0] / 1000, at[1] + m[1] / 1000, at[2] + m[2] / 1000] as Vec3
    })
  })
}

describe("the tour's shots of a craft seen whole", () => {
  it('keep it in the part of the picture beside the panel', () => {
    const [width, height] = [1600, 1000]
    const { visible } = tourRoom(width, height, false, 64)
    const scene = new Apollo11Scene(realApollo11Trajectory())
    const clock = new Apollo11Clock(APOLLO11_STATIONS, { arrived: () => {}, ended: () => {} }, true)
    clock.start()
    const starts = APOLLO11_STATIONS.map((_, i) => APOLLO11_STATIONS.slice(0, i).reduce((sum, s) => sum + s.seconds, 0))
    const memory: { shot: ShotMemory | null } = { shot: null }
    const worst = new Map<string, { out: number; t: number }>()
    for (let t = 0; t < clock.length - 1; t += 0.25) {
      clock.seek(t)
      const { stationIndex, get, take, piece } = clock.moment
      const station = APOLLO11_STATIONS[stationIndex]
      const camera = tourCamera(scene, { stationId: station.id, stationSeconds: t - starts[stationIndex], get, take, piece, inOrbit: station.maxRate !== undefined, aspect: width / height, visible }, memory)
      if (!camera || camera.spec.kind !== 'orbit' || camera.framing.inside) continue
      // How far past the edge of the part seen (in its own halves) the farthest corner is.
      // After the service module is cast off only the command module is filmed (round its middle).
      const shown = get > CM_SM_SEPARATION ? corners([[-2, -2, -2], [2, 2, 2]]).map((m) => camera.aimKm.map((v, k) => v + m[k] / 1000) as Vec3) : drawnCorners(scene, camera.subject)
      const out = Math.max(0, ...shown.map((corner) => {
        const point = screenPoint(camera.framing, corner, width / height)
        if (!point) return 1
        return Math.max(Math.abs(point[0] - visible.centre[0]) / visible.half[0], Math.abs(point[1] - visible.centre[1]) / visible.half[1]) - 1
      }))
      const key = `${station.id} ${camera.shotKey}`
      if (out > (worst.get(key)?.out ?? 0)) worst.set(key, { out, t })
    }
    const cut = [...worst].filter(([, { out }]) => out > 0.02).map(([key, { out, t }]) => `${key}: ${(out * 100).toFixed(0)} % past the edge at ${t.toFixed(1)} s`)
    expect(cut).toEqual([])
  }, 300_000)
})
