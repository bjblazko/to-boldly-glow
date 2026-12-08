import { describe, expect, it } from 'vitest'
import { tourCamera, type ShotMemory, type TourCamera } from '../src/missions/apollo11/apollo11Camera'
import { Apollo11Clock } from '../src/missions/apollo11/apollo11Clock'
import { Apollo11Scene } from '../src/missions/apollo11/apollo11Scene'
import { APOLLO11_STATIONS } from '../src/missions/apollo11/apollo11Stations'
import { composeFraming, screenPoint } from '../src/missions/apollo11/composition'
import type { Vec3 } from '../src/math/tuples'
import { realApollo11Trajectory } from './support/apollo11Files'

// The camera language (docs/superpowers/specs/2026-12-06-apollo11-camera-language-design.md): the
// rules a shot's numbers can be checked against. The landing station is the pilot.

describe('composing a shot', () => {
  it('turns the camera so the subject lands on the given point of the picture', () => {
    const framing = { eyeKm: [0, 0, 0] as Vec3, lookKm: [0, 0.1, 0] as Vec3, up: [0, 0, 1] as Vec3, fov: 0.5 }
    const subject: Vec3 = [0.01, 0.1, 0.005]
    for (const point of [[0.33, -0.2], [-0.33, 0.33], [0, 0]] as [number, number][]) {
      const composed = composeFraming(framing, subject, point, 16 / 9)
      const [x, y] = screenPoint(composed, subject, 16 / 9)!
      expect(x).toBeCloseTo(point[0], 3)
      expect(y).toBeCloseTo(point[1], 3)
    }
  })
})

// Shots that show something other than the craft's middle where they are composed: a body behind
// it, a part of it, the hull from on it (and a ground camera looking at a place).
const UNCOMPOSED = new Set(['body', 'detail', 'hull'])

interface Seen {
  key: string
  tourSeconds: number
  middle: TourCamera
}

// The station's shots as the viewer sees them: each with its length in tour seconds, and the
// camera in its middle.
function shotsOf(stationId: string): Seen[] {
  const scene = new Apollo11Scene(realApollo11Trajectory())
  const clock = new Apollo11Clock(APOLLO11_STATIONS, { arrived: () => {}, ended: () => {} }, true)
  clock.start()
  const index = APOLLO11_STATIONS.findIndex((s) => s.id === stationId)
  const start = APOLLO11_STATIONS.slice(0, index).reduce((sum, s) => sum + s.seconds, 0)
  const memory: { shot: ShotMemory | null } = { shot: null }
  const runs: { key: string; cameras: TourCamera[] }[] = []
  for (let t = 0; t < APOLLO11_STATIONS[index].seconds; t += 0.25) {
    clock.seek(start + t)
    const { get, take, piece } = clock.moment
    const camera = tourCamera(scene, { stationId, stationSeconds: t, get, take, piece, inOrbit: true }, memory)
    if (!camera) continue
    if (runs.at(-1)?.key === camera.shotKey) runs.at(-1)!.cameras.push(camera)
    else runs.push({ key: camera.shotKey, cameras: [camera] })
  }
  return runs.map(({ key, cameras }) => ({ key, tourSeconds: cameras.length * 0.25, middle: cameras[Math.floor(cameras.length / 2)] }))
}

describe.each(APOLLO11_STATIONS.map((s) => s.id))('%s, shot by shot', (stationId) => {
  const shots = shotsOf(stationId)

  it('holds every shot for at least 3 seconds', () => {
    const short = shots.slice(0, -1).filter((s) => s.tourSeconds < 3).map((s) => `${s.key} ${s.tourSeconds} s`)
    expect(short).toEqual([])
  })

  it('never cuts to the same framing again', () => {
    const repeated = shots.slice(1).filter((s, i) => JSON.stringify(s.middle.spec) === JSON.stringify(shots[i].middle.spec)).map((s) => s.key)
    expect(repeated).toEqual([])
  })

  it('composes its outside shots rather than putting the craft dead centre (a far shot with a body behind it aside)', () => {
    const centred = shots
      .filter((s) => !s.middle.framing.inside && !UNCOMPOSED.has(s.middle.spec.kind) && !(s.middle.spec.kind === 'ground' && s.middle.spec.look))
      .filter((s) => {
        const [x, y] = screenPoint(s.middle.framing, s.middle.aimKm, 16 / 9) ?? [1, 1]
        return Math.hypot(x, y) < 0.1
      })
      .map((s) => s.key)
    expect(centred).toEqual([])
  })

  it.runIf(stationId === 'landing')("gives Armstrong's look out of his window for a place to land its time (in real time)", () => {
    const window = shots.find((s) => s.middle.framing.inside && JSON.stringify(s.middle.spec).includes('"look":[0.8,4,3.4]'))
    expect(window?.tourSeconds).toBeGreaterThanOrEqual(20)
  })
})
