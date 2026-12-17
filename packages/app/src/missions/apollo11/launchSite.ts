import type { Vec3 } from '../../math/tuples'
import { earthFixedToEcliptic } from '../../time/earthFrame'
import { APOLLO11_RANGE_ZERO_UTC } from './apollo11Events'

// Launch Complex 39, pad A, turning with Earth: where Apollo 11 stood and the frame its climb was
// measured in (the postflight trajectory's: up at the pad, along the flight azimuth, to its right).
// Geodetic place: where its launch mount is in the aerial photographs of the pad (launch-imagery.json:
// 1 m east and 14 m south of 28.608422 N, 80.604133 W, the pad's published place), on the WGS 84
// ellipsoid; the hardstand 48 ft over the sea. The ecliptic frame of J2000, km from Earth's centre.

const DEG = Math.PI / 180
export const PAD_LATITUDE = 28.608422 - 14 / 110_829.3
export const PAD_LONGITUDE = -80.604133 + 1 / 97_803.9
export const FLIGHT_AZIMUTH = 72.058
// The pad's own azimuth (the rocket's fins I-III east-west), before the roll to the flight's.
export const PAD_AZIMUTH = 90
// WGS 84.
const A_KM = 6378.137
const FLATTENING = 1 / 298.257223563

// How high things stand (m over the ground round the pad, which lies about at sea level): the
// hardstand; on its pedestals the mobile launcher's underside, its deck; the F-1s' exits on the deck
// (the first stage's base 3 m over them); and where the tour's path has the rocket: Columbia's
// frame, 91.5 m over the exits (craftChoreography.ts's stack, the third stage's base under it).
export const HARDSTAND_M = 14.6
export const LAUNCHER_BOTTOM_M = HARDSTAND_M + 6.7
export const LAUNCHER_DECK_M = LAUNCHER_BOTTOM_M + 8.43
export const ENGINES_M = LAUNCHER_DECK_M - 3.0
export const COLUMBIA_OVER_ENGINES_M = 85.71 + 5.79
export const STANDING_M = ENGINES_M + COLUMBIA_OVER_ENGINES_M

const julian = (get: number) => 2440587.5 + (APOLLO11_RANGE_ZERO_UTC + get * 1000) / 86_400_000

// The pad's place and its axes in the Earth-fixed frame (km, unit vectors).
function earthFixed(): { place: Vec3; up: Vec3; east: Vec3; north: Vec3 } {
  const [lat, lon] = [PAD_LATITUDE * DEG, PAD_LONGITUDE * DEG]
  const e2 = FLATTENING * (2 - FLATTENING)
  const n = A_KM / Math.sqrt(1 - e2 * Math.sin(lat) ** 2)
  const up: Vec3 = [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)]
  return {
    place: [n * Math.cos(lat) * Math.cos(lon), n * Math.cos(lat) * Math.sin(lon), n * (1 - e2) * Math.sin(lat)],
    up,
    east: [-Math.sin(lon), Math.cos(lon), 0],
    north: [-Math.sin(lat) * Math.cos(lon), -Math.sin(lat) * Math.sin(lon), Math.cos(lat)],
  }
}

const FIXED = earthFixed()

// The pad's axes in Earth's own frame (x to Greenwich, z to the north pole).
export const PAD_AXES = { east: FIXED.east, north: FIXED.north, up: FIXED.up }
// The radius of the ground's curvature round the pad (km): the Gaussian mean, as the world's ground
// is drawn with it.
export const PAD_GROUND_RADIUS_KM = (() => {
  const lat = PAD_LATITUDE * DEG
  const e2 = FLATTENING * (2 - FLATTENING)
  const w = 1 - e2 * Math.sin(lat) ** 2
  return Math.sqrt(((A_KM * (1 - e2)) / w ** 1.5) * (A_KM / Math.sqrt(w)))
})()

export interface PadFrame {
  // The pad (its ground, at sea level) from Earth's centre, km.
  place: Vec3
  up: Vec3
  east: Vec3
  north: Vec3
  // Along the flight azimuth and to its right (the trajectory table's z and y).
  downrange: Vec3
  right: Vec3
}

const combine = (a: Vec3, ka: number, b: Vec3, kb: number): Vec3 => [a[0] * ka + b[0] * kb, a[1] * ka + b[1] * kb, a[2] * ka + b[2] * kb]

// The pad at a mission time, among the stars (ecliptic J2000, from Earth's centre).
export function padFrame(get: number): PadFrame {
  const turn = earthFixedToEcliptic(julian(get))
  const [up, east, north] = [turn(FIXED.up), turn(FIXED.east), turn(FIXED.north)]
  const azimuth = FLIGHT_AZIMUTH * DEG
  return {
    place: turn(FIXED.place),
    up,
    east,
    north,
    downrange: combine(north, Math.cos(azimuth), east, Math.sin(azimuth)),
    right: combine(east, Math.cos(azimuth), north, -Math.sin(azimuth)),
  }
}

// Where a point (km from the origin, its Earth's centre at `earthKm`) is in the pad's frame: m east,
// north and up of the pad at sea level - in double precision, before it is handed to float32.
export function inPadFrame(frame: PadFrame, earthKm: Vec3, pointKm: Vec3): Vec3 {
  const d = [0, 1, 2].map((k) => (pointKm[k] - earthKm[k] - frame.place[k]) * 1000)
  const dot = (axis: Vec3) => axis[0] * d[0] + axis[1] * d[1] + axis[2] * d[2]
  return [dot(frame.east), dot(frame.north), dot(frame.up)]
}

// A point given in the pad's frame (m: east, north, up over the ground there) among the stars (km).
export function padPoint(frame: PadFrame, [east, north, up]: Vec3): Vec3 {
  return [0, 1, 2].map((k) => frame.place[k] + (frame.east[k] * east + frame.north[k] * north + frame.up[k] * up) / 1000) as Vec3
}
