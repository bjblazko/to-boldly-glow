import type { Vec3 } from '../../math/tuples'
import { padFrame, STANDING_M } from './launchSite'
import { parseTrack, sampleTrack, type Leg, type Track } from './apollo11Trajectory'

// The Saturn V's climb from pad 39A to orbit (the data pipeline's apollo11Launch.ts, ascent.bin):
// where it was relative to the pad - up, to the right of the flight azimuth, along it (m; up counted
// from where it stood) - and how far its engines had tipped it over, every half to two seconds.
// Turned with Earth into the tour's frame here, so the rocket stays on the pad to the centimetre.
// At the third stage's first cutoff it joins the parking orbit (translunar.bin): that one is
// reconstructed from the cutoff's documented state, some kilometres from the measured climb's end
// (the documents count its height from a sphere; the climb from the ellipsoid) - closed over the
// second stage's last minutes, where nothing near shows it.

// The pitch records follow the places, their times counted on by this.
const PITCH_RECORDS = 100_000
const JOIN_FROM = 420

export interface AscentMoment {
  // Up, right and along the flight from the standing place (m), and the pitch (radians from upright
  // toward the flight's direction).
  rise: Vec3
  pitch: number
  // How high Columbia's frame is over the ground at the pad's level (km), as the climb measures it.
  heightKm: number
}

function split(track: Track): { places: Track; pitches: Track } {
  const half = track.times.length / 2
  const pitches = { times: track.times.slice(half).map((t) => t - PITCH_RECORDS), positions: track.positions.slice(half * 3) }
  return { places: { times: track.times.slice(0, half), positions: track.positions.slice(0, half * 3) }, pitches }
}

const smooth = (u: number) => {
  const s = Math.min(1, Math.max(0, u))
  return s * s * (3 - 2 * s)
}

export function launchAscent(buffer: ArrayBuffer, parking: (get: number) => Vec3 | null): { leg: Leg; at: (get: number) => AscentMoment | null } {
  const { places, pitches } = split(parseTrack(buffer))
  const end = places.times[places.times.length - 1]
  // Before the first record (and the first motion) it stands.
  const rise = (get: number): Vec3 => (get <= places.times[0] ? [0, 0, 0] : (sampleTrack(places, Math.min(get, end)) as Vec3))
  const measured = (get: number): Vec3 => {
    const frame = padFrame(get)
    const [up, right, along] = rise(get)
    const height = STANDING_M + up
    return [0, 1, 2].map((k) => frame.place[k] + (frame.up[k] * height + frame.right[k] * right + frame.downrange[k] * along) / 1000) as Vec3
  }
  const join = (() => {
    const there = parking(end)
    const here = measured(end)
    return there ? ([0, 1, 2].map((k) => there[k] - here[k]) as Vec3) : ([0, 0, 0] as Vec3)
  })()
  const position = (get: number): Vec3 => {
    const w = smooth((get - JOIN_FROM) / (end - JOIN_FROM))
    const p = measured(get)
    return [p[0] + join[0] * w, p[1] + join[1] * w, p[2] + join[2] * w]
  }
  const start = -3600
  const at = (get: number): AscentMoment | null => {
    if (get < start || get > end) return null
    const r = rise(get)
    // Over the ground's sphere under it, not along the pad's up: far out the Earth curves away below.
    const heightKm = Math.hypot(...position(get)) - Math.hypot(...padFrame(get).place)
    return { rise: r, pitch: get <= pitches.times[0] ? 0 : (sampleTrack(pitches, Math.min(get, end))?.[0] ?? 0), heightKm }
  }
  return { leg: { start, end, at: (get) => (get < start || get > end ? null : position(get)) }, at }
}
