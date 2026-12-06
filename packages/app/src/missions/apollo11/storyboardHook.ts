import type { Vec3 } from '../../math/tuples'
import type { Apollo11Clock } from './apollo11Clock'
import type { Apollo11Scene } from './apollo11Scene'
import type { TourCamera } from './apollo11Camera'
import { APOLLO11_STATIONS } from './apollo11Stations'

// The storyboard's way into a running tour (scripts/storyboard.ts), on the dev server only: seek
// to a place in the tour and read back what the camera does there - which shot, from where, at
// what, how big - to lay the frames out as contact sheets and measure their composition.

export interface StoryboardFrame {
  position: number
  get: number
  stationId: string
  shotKey: string
  spec: unknown
  subject: string
  eyeKm: Vec3
  lookKm: Vec3
  up: Vec3
  fov: number
  inside: boolean
  aimKm: Vec3
  sizeM: number
  // Where the landing site and the Moon's centre are (km, as the eye).
  siteKm: Vec3 | null
  moonKm: Vec3
}

export interface StoryboardHook {
  length: number
  stationStarts: number[]
  seek(position: number): void
  frame(): StoryboardFrame | null
}

declare global {
  var __apollo11Storyboard: StoryboardHook | undefined
}

export function exposeStoryboard(clock: Apollo11Clock, stationStarts: number[], last: () => TourCamera | null, scene: Apollo11Scene): void {
  if (!import.meta.env.DEV) return
  globalThis.__apollo11Storyboard = {
    length: clock.length,
    stationStarts,
    seek: (position) => {
      clock.setPaused(true)
      clock.seek(position)
    },
    frame: () => {
      const camera = last()
      if (!camera) return null
      const { stationIndex, get } = clock.moment
      const station = APOLLO11_STATIONS[stationIndex]
      const { eyeKm, lookKm, up, fov, inside } = camera.framing
      return { position: clock.position, get, stationId: station.id, shotKey: camera.shotKey, spec: camera.spec, subject: camera.subject, eyeKm, lookKm, up, fov, inside: inside ?? false, aimKm: camera.aimKm, sizeM: camera.sizeM, siteKm: scene.siteNowKm(), moonKm: scene.moonKm() }
    },
  }
}
