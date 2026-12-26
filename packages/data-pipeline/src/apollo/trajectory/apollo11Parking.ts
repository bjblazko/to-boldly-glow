import { gmstDegrees, localToInertial, precessionToDate, transposeTimes } from './frames'
import { acceleration, RANGE_ZERO_JD } from './apollo11Translunar'
import { integrate, type State, type Vec3 } from './propagate'

// Apollo 11 in its parking orbit, from the S-IVB's first cutoff to the second burn's ignition: the
// documented state at cutoff ("Apollo by the Numbers", NASA SP-4029, Apollo 11 ascent phase table)
// coasted through the same field as the way to the Moon, pushed gently forward by the S-IVB's
// hydrogen venting.

const FT = 0.0003048
const NMI = 1.852
// The ascent table's altitudes are over the Fischer ellipsoid (the liftoff's is 0.032 n mi), not
// the sphere the orbit's apogee and perigee are counted from: at the cutoff's 32.5 degrees north the
// ellipsoid lies some 6 km under the sphere.
const FISCHER = { a: 6378.166, f: 1 / 298.3 }

// The ellipsoid's radius (km) under a geocentric latitude (degrees).
export function ellipsoidRadius(latitude: number): number {
  const b = FISCHER.a * (1 - FISCHER.f)
  const phi = (latitude * Math.PI) / 180
  return (FISCHER.a * b) / Math.hypot(b * Math.cos(phi), FISCHER.a * Math.sin(phi))
}

export const FIRST_CUTOFF = {
  get: 11 * 60 + 39.33,
  altitude: 103.202 * NMI,
  speed: 25561.6 * FT, // space-fixed
  latitude: 32.4865, // geocentric
  longitude: -53.4588,
  flightPath: 0.011,
  heading: 88.414,
}
// The engine's tailoff over the ten seconds to the insertion, on which the documented orbit is
// counted: 25,561.6 ft/s at cutoff, 25,567.8 at 000:11:49.33 (ABTN), given at once at the cutoff.
const TAILOFF = (25567.8 - 25561.6) * FT

// The second burn's ignition (ABTN), where the coast in the parking orbit ends.
export const TLI_IGNITION = 2 * 3600 + 44 * 60 + 16.2

export function firstCutoffState(): State {
  const jd = RANGE_ZERO_JD + FIRST_CUTOFF.get / 86400
  const local = localToInertial({ ...FIRST_CUTOFF, speed: FIRST_CUTOFF.speed + TAILOFF, radius: ellipsoidRadius(FIRST_CUTOFF.latitude) + FIRST_CUTOFF.altitude }, gmstDegrees(jd))
  const p = precessionToDate(jd)
  return { t: FIRST_CUTOFF.get, position: transposeTimes(p, local.position), velocity: transposeTimes(p, local.velocity) }
}

// The S-IVB vented its boiling hydrogen aft the whole time, a thrust of some 30 lbf on the
// 135-tonne stack: 1 mm/s² along the flight meets both the documented speed at the second burn's
// ignition (25,560.2 ft/s, ABTN) and where it was lit (172.55 degrees E, MR) - without it the
// orbit comes round 35 ft/s too fast and a degree too far east.
const VENT = 1e-6 // km/s²

const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (v: Vec3): Vec3 => {
  const length = Math.hypot(...v)
  return [v[0] / length, v[1] / length, v[2] / length]
}

export function parkingOrbit(sample?: (state: State) => void): State {
  const start = firstCutoffState()
  const normal = unit(cross(start.position, start.velocity))
  const vented = (t: number, r: Vec3): Vec3 => {
    const [g, forward] = [acceleration(t, r), unit(cross(normal, r))]
    return [g[0] + VENT * forward[0], g[1] + VENT * forward[1], g[2] + VENT * forward[2]]
  }
  return integrate(start, TLI_IGNITION, { step: 20, acceleration: vented, sample })
}

// The geocentric longitude (degrees east) under a state, for comparing with the record.
export function longitudeOf(state: State): number {
  const jd = RANGE_ZERO_JD + state.t / 86400
  const p = precessionToDate(jd)
  const [x, y] = [p[0] * state.position[0] + p[1] * state.position[1] + p[2] * state.position[2], p[3] * state.position[0] + p[4] * state.position[1] + p[5] * state.position[2]]
  const longitude = (Math.atan2(y, x) * 180) / Math.PI - gmstDegrees(jd)
  return ((longitude + 540) % 360) - 180
}
