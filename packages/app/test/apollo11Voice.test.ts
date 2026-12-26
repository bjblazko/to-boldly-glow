import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { Apollo11Clock } from '../src/missions/apollo11/apollo11Clock'
import { APOLLO11_STATIONS } from '../src/missions/apollo11/apollo11Stations'
import { RADIO } from '../src/missions/apollo11/tourSoundEvents'
import { missionClipId } from '../src/missions/missionTimeline'
import type { NarrationManifest } from '../src/narration/narrationManifest'

const manifest = JSON.parse(readFileSync(join(__dirname, '..', 'public', 'narration', 'manifest.json'), 'utf8')) as NarrationManifest
// The countdown's recording (tourSoundDriver.ts) and the radio, by mission time.
const HEARD = [-8.3, ...RADIO.map((clip) => clip.get)]
// Between the narrator's last word and the first of the recordings.
const BREATH = 1

// The longest reading of a station, of every voice and language.
function longestReading(stationId: string): number {
  return Math.max(0, ...Object.values(manifest.voices).flatMap((voice) => Object.values(voice.clips).map((clips) => clips[missionClipId('apollo11', stationId)]?.seconds ?? 0)))
}

describe("the Apollo 11 tour's narrator", () => {
  it('has finished reading a station before its first recording from the time is heard', () => {
    const clock = new Apollo11Clock(APOLLO11_STATIONS, { arrived: () => {}, ended: () => {} }, true)
    clock.start()
    let start = 0
    const early: string[] = []
    for (const station of APOLLO11_STATIONS) {
      const first = HEARD.filter((get) => get >= station.from && get < station.to).sort((a, b) => a - b)[0]
      if (first !== undefined) {
        let t = start
        for (; t < start + station.seconds; t += 0.1) {
          clock.seek(t)
          if (clock.moment.get >= first) break
        }
        const needed = longestReading(station.id) + BREATH
        if (t - start < needed) early.push(`${station.id}: heard at ${(t - start).toFixed(1)} s, read until ${needed.toFixed(1)} s`)
      }
      start += station.seconds
    }
    expect(early).toEqual([])
  })

  it('has finished reading a station before the next one begins', () => {
    const short = APOLLO11_STATIONS.filter((station) => longestReading(station.id) + BREATH > station.seconds).map((station) => station.id)
    expect(short).toEqual([])
  })
})
