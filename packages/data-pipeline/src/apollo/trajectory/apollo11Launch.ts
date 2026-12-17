import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Vec3 } from './propagate'

// Apollo 11's climb from the pad to orbit as it was measured: the postflight trajectory's table of
// positions, velocities and accelerations relative to the launch site (data/as506-ascent.json:
// D5-15560-6, table B-I), transcribed at chosen times and made smooth between them. In the table's
// frame, metres: x straight up at the pad, y right of the flight's direction, z along it (72.058
// degrees east of north) - x here counted from where the rocket stood.

interface Row {
  t: number
  position: Vec3
  velocity: Vec3
  // Up and along the flight (the table's sideways one, under 1 m/s², is left out).
  acceleration: Vec3
}

const FILE = join(dirname(fileURLToPath(import.meta.url)), '../../../data/as506-ascent.json')
const TABLE = JSON.parse(readFileSync(FILE, 'utf8')) as { rows: number[][] }
const STANDING = TABLE.rows[0][1]
const ROWS: Row[] = TABLE.rows.map(([t, x, y, z, vx, vy, vz, ax, az]) => ({ t, position: [x - STANDING, y, z], velocity: [vx, vy, vz], acceleration: [ax, 0, az] }))

const DEG = Math.PI / 180
export const FLIGHT_AZIMUTH = 72.058 * DEG
export const FIRST_MOTION = 0.3
export const THIRD_STAGE_CUTOFF = 699.33
// The table gives whole metres: up to here the positions come from its velocities instead.
const INTEGRATED_UNTIL = 15

interface Knot {
  t: number
  value: Vec3
  slope: Vec3
}

function hermite(a: Knot, b: Knot, t: number): Vec3 {
  const span = b.t - a.t
  const s = (t - a.t) / span
  const [h00, h10, h01, h11] = [2 * s ** 3 - 3 * s ** 2 + 1, s ** 3 - 2 * s ** 2 + s, -2 * s ** 3 + 3 * s ** 2, s ** 3 - s ** 2]
  return [0, 1, 2].map((k) => h00 * a.value[k] + h10 * span * a.slope[k] + h01 * b.value[k] + h11 * span * b.slope[k]) as Vec3
}

// The distance covered over an interval whose velocity is that Hermite piece: its integral.
function covered(a: Row, b: Row): Vec3 {
  const h = b.t - a.t
  return [0, 1, 2].map((k) => (h * (a.velocity[k] + b.velocity[k])) / 2 + (h * h * (a.acceleration[k] - b.acceleration[k])) / 12) as Vec3
}

// The rows with the first seconds' positions integrated.
function smoothRows(): Row[] {
  const rows = ROWS.slice(1)
  rows[0] = { ...rows[0], position: [0, 0, 0] }
  for (let i = 1; i < rows.length && rows[i].t <= INTEGRATED_UNTIL; i++) {
    const step = covered(rows[i - 1], rows[i])
    rows[i] = { ...rows[i], position: rows[i - 1].position.map((value, k) => value + step[k]) as Vec3 }
  }
  return rows
}

const PATH = smoothRows()

// Where the rocket is at a mission time (GET, s): still on the pad before it moves.
export function ascentPosition(t: number): Vec3 {
  if (t <= PATH[0].t) return [0, 0, 0]
  const i = Math.max(1, PATH.findIndex((row) => row.t >= t))
  const [a, b] = [PATH[i - 1], PATH[i]].map((row) => ({ t: row.t, value: row.position, slope: row.velocity }))
  return hermite(a, b, t)
}

// The way its engines pushed, as an angle from straight up at the pad toward the flight's direction:
// what the accelerometers felt - the acceleration among the stars, less gravity. The rocket pointed
// so (its drag acts along it too, at no angle of attack to speak of).
const SPIN = 7.2921159e-5
const LATITUDE = 28.608422 * DEG
const EARTH_MU = 3.986004418e14
// Earth's centre from the pad, along the table's axes (its flattening apart).
const PAD_RADIUS = 6_373_300
const OMEGA: Vec3 = [SPIN * Math.sin(LATITUDE), -SPIN * Math.cos(LATITUDE) * Math.sin(FLIGHT_AZIMUTH), SPIN * Math.cos(LATITUDE) * Math.cos(FLIGHT_AZIMUTH)]
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]

export function feltAcceleration({ position, velocity, acceleration }: Row): Vec3 {
  const r: Vec3 = [PAD_RADIUS + position[0], position[1], position[2]]
  const [coriolis, centrifugal] = [cross(OMEGA, velocity), cross(OMEGA, cross(OMEGA, r))]
  const distance = Math.hypot(...r)
  return [0, 1, 2].map((k) => acceleration[k] + 2 * coriolis[k] + centrifugal[k] + (EARTH_MU * r[k]) / distance ** 3) as Vec3
}

// Rows with an engine pushing hard enough to tell (not in the stagings' gaps).
const PUSHING = 5
const PITCHES: [number, number][] = [
  [FIRST_MOTION, 0],
  ...PATH.filter((row) => row.t >= 16).flatMap((row): [number, number][] => {
    const felt = feltAcceleration(row)
    return Math.hypot(...felt) > PUSHING ? [[row.t, Math.atan2(felt[2], felt[0])]] : []
  }),
]

const knownPitch = (t: number): number => {
  const i = PITCHES.findIndex(([time]) => time >= t)
  if (i < 0) return PITCHES[PITCHES.length - 1][1]
  if (i === 0) return PITCHES[0][1]
  const [[t0, p0], [t1, p1]] = [PITCHES[i - 1], PITCHES[i]]
  return p0 + ((p1 - p0) * (t - t0)) / (t1 - t0)
}

// Averaged over some seconds: the rocket's hundred metres do not turn in corners.
export function ascentPitch(t: number): number {
  const half = Math.min(4, Math.max(0.5, t / 10))
  const steps = 8
  return Array.from({ length: 2 * steps + 1 }, (_, j) => knownPitch(t + ((j - steps) / steps) * half)).reduce((sum, p) => sum + p, 0) / (2 * steps + 1)
}

export interface AscentRecord {
  t: number
  position: Vec3
}

// ascent.bin's records: the rocket's place every half second, then second, then two; then, after
// them all, its pitch at the same times (radians, in x; the times counted on by PITCH_RECORDS).
export const PITCH_RECORDS = 100_000
export function ascentRecords(): AscentRecord[] {
  const times: number[] = []
  for (let t = 0; t < THIRD_STAGE_CUTOFF; t += t < 20 ? 0.5 : t < 170 ? 1 : 2) times.push(t)
  times.push(THIRD_STAGE_CUTOFF)
  return [...times.map((t) => ({ t, position: ascentPosition(t) })), ...times.map((t): AscentRecord => ({ t: t + PITCH_RECORDS, position: [ascentPitch(t), 0, 0] }))]
}
