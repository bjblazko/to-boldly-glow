import { describe, expect, it } from 'vitest'
import { tourCamera, type ShotMemory } from '../src/missions/apollo11/apollo11Camera'
import { Apollo11Clock } from '../src/missions/apollo11/apollo11Clock'
import { FILM_CUT } from '../src/missions/apollo11/apollo11Cut'
import { Apollo11Scene } from '../src/missions/apollo11/apollo11Scene'
import { radioWords } from '../src/missions/apollo11/radioSubtitles'
import { realApollo11Trajectory } from './support/apollo11Files'

const { stations, starts } = FILM_CUT

describe('the Apollo 11 film', () => {
  it('runs some 20 minutes, its stations in mission order', () => {
    const minutes = stations.reduce((sum, s) => sum + s.seconds, 0) / 60
    expect(minutes).toBeGreaterThan(17)
    expect(minutes).toBeLessThan(22)
    for (const [i, station] of stations.entries()) if (i > 0) expect(station.from).toBeGreaterThanOrEqual(stations[i - 1].to)
  })

  it('never speeds time up: mission time runs at most at real time, jumping only at a cut', () => {
    const clock = new Apollo11Clock(stations, { arrived: () => {}, ended: () => {} }, true)
    clock.start()
    let last: { get: number; take: number; station: number } | null = null
    const fast: string[] = []
    for (let t = 0; t < clock.length - 1; t += 0.25) {
      clock.seek(t)
      const { get, take, stationIndex } = clock.moment
      if (last && last.station === stationIndex && last.take === take && (get - last.get) / 0.25 > 1.01) fast.push(`${stations[stationIndex].id} at ${t} s: ${((get - last.get) / 0.25).toFixed(1)}x`)
      last = { get, take, station: stationIndex }
    }
    expect(fast.slice(0, 5)).toEqual([])
  })

  it('cuts no shot shorter than a second (a flicker)', () => {
    const scene = new Apollo11Scene(realApollo11Trajectory())
    const clock = new Apollo11Clock(stations, { arrived: () => {}, ended: () => {} }, true)
    clock.start()
    const memory: { shot: ShotMemory | null } = { shot: null }
    const shots: { key: string; from: number; to: number }[] = []
    for (let t = 0; t < clock.length - 1; t += 0.1) {
      clock.seek(t)
      const { stationIndex, get, take, piece } = clock.moment
      const station = stations[stationIndex]
      const camera = tourCamera(scene, { stationId: station.id, stationSeconds: t - starts[stationIndex], get, take, piece, inOrbit: station.maxRate !== undefined, aspect: 21 / 9 }, memory)
      if (!camera) continue
      const last = shots.at(-1)
      if (last?.key === camera.shotKey) last.to = t
      else shots.push({ key: camera.shotKey, from: t, to: t })
    }
    // The last shot of the film may end it as it likes.
    const flickers = shots.slice(0, -1).filter((s) => s.to - s.from < 0.9).map((s) => `${s.key} at ${s.from.toFixed(1)} s`)
    expect(flickers).toEqual([])
  }, 300_000)

  it('subtitles the landing in either language', () => {
    // "The Eagle has landed" some 23 s after the contact light (102:45:39.9).
    const landed = 102 * 3600 + 46 * 60 + 4
    expect(radioWords(landed, 'en')).toContain('Eagle has landed')
    expect(radioWords(landed, 'de')).toContain('Adler ist gelandet')
    expect(radioWords(50 * 3600, 'en')).toBeNull()
  })
})
