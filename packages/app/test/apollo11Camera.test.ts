import { describe, expect, it } from 'vitest'
import { tourCamera, type ShotMemory } from '../src/missions/apollo11/apollo11Camera'
import { Apollo11Clock } from '../src/missions/apollo11/apollo11Clock'
import { Apollo11Scene } from '../src/missions/apollo11/apollo11Scene'
import { APOLLO11_STATIONS } from '../src/missions/apollo11/apollo11Stations'
import { realApollo11Trajectory } from './support/apollo11Files'

describe("the tour's camera over the whole tour", () => {
  it('is always a real place and never jumps within a shot', () => {
    const scene = new Apollo11Scene(realApollo11Trajectory())
    const clock = new Apollo11Clock(APOLLO11_STATIONS, { arrived: () => {}, ended: () => {} }, true)
    clock.start()
    const starts = APOLLO11_STATIONS.map((_, i) => APOLLO11_STATIONS.slice(0, i).reduce((sum, s) => sum + s.seconds, 0))
    const memory: { shot: ShotMemory | null } = { shot: null }
    const problems: string[] = []
    let last = null as { key: string; eye: number[] } | null
    // Ten frames a second, all but the last second (the path ends at entry interface).
    for (let t = 0; t < clock.length - 1; t += 0.1) {
      clock.seek(t)
      const { stationIndex, get, take, piece } = clock.moment
      const camera = tourCamera(scene, { stationId: APOLLO11_STATIONS[stationIndex].id, stationSeconds: t - starts[stationIndex], get, take, piece, inOrbit: APOLLO11_STATIONS[stationIndex].maxRate !== undefined }, memory)
      if (!camera) continue
      const { eyeKm, lookKm, up, fov } = camera.framing
      if (![...eyeKm, ...lookKm, ...up, fov].every(Number.isFinite)) problems.push(`not a number at ${t.toFixed(1)} s`)
      // In a cabin the camera is fixed to the cockpit as it is drawn, which may move in its craft's
      // frame (the command module casting off its service module): no jump in the picture.
      if (last?.key === camera.shotKey && !camera.framing.inside) {
        const step = Math.hypot(...eyeKm.map((v, i) => v - last!.eye[i])) * 1000
        const distance = Math.hypot(...eyeKm) * 1000
        if (step > 0.05 * distance + 1) problems.push(`a ${step.toFixed(0)} m jump at ${t.toFixed(1)} s (${camera.shotKey})`)
      }
      last = { key: camera.shotKey, eye: [...eyeKm] }
      // Never under the Moon's ground (the landing site's level, the ground there is near it).
      const moon = scene.moonKm()
      const height = (Math.hypot(...eyeKm.map((v, k) => v - moon[k])) - Math.hypot(...scene.siteNowKm()!.map((v, k) => v - moon[k]))) * 1000
      if (height < 1) problems.push(`${height.toFixed(0)} m under the ground at ${t.toFixed(1)} s (${camera.shotKey})`)
    }
    expect(problems.slice(0, 10)).toEqual([])
  }, 300_000)
})

describe("the tour's shots on the craft", () => {
  it('stand on the craft as it is drawn, also while Columbia is turned round for Eagle', async () => {
    const { mat4, vec3 } = await import('gl-matrix')
    const { actorMatrix } = await import('../src/learn/apolloRoute/closeupChoreography')
    const { craftAt } = await import('../src/missions/apollo11/craftChoreography')
    const { craftTurns } = await import('../src/missions/apollo11/craftTurns')
    const { STATION_SHOTS } = await import('../src/missions/apollo11/stationShots')
    const scene = new Apollo11Scene(realApollo11Trajectory())
    // Over Columbia's shoulder to Eagle, while it is turned round in its frame.
    const pinned = STATION_SHOTS.docking.pinned!.find((p) => p.spec.kind === 'hull')!
    const get = (pinned.from + pinned.to) / 2
    const camera = tourCamera(scene, { stationId: 'docking', stationSeconds: 0, get }, { shot: null })!
    // Where the renderer draws Columbia's model (its CSM actor in Columbia's frame).
    const cast = craftAt(get)
    const actor = cast.columbia.find((a) => a.model === 'csm')!
    const model = mat4.multiply(mat4.create(), craftTurns(scene, cast).columbia!, actorMatrix(actor))
    // Halfway through its slow move out to the side (eased: halfway there too).
    const spec = pinned.spec as { eye: [number, number, number]; to?: { eye: [number, number, number] } }
    const to = spec.to?.eye ?? spec.eye
    const eye = vec3.lerp(vec3.create(), spec.eye, to, 0.5)
    const eyeInModel = vec3.transformMat4(vec3.create(), eye, model)
    const columbiaKm = scene.craftKm('columbia')!
    const expected = [0, 1, 2].map((k) => columbiaKm[k] + eyeInModel[k] / 1000)
    const off = Math.hypot(...camera.framing.eyeKm.map((v, k) => v - expected[k])) * 1000
    expect(off).toBeLessThan(0.01)
  })
})
