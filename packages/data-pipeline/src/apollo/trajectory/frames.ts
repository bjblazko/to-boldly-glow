// From where a spacecraft was over the turning Earth to the geocentric frame of Earth's mean
// equator and equinox of J2000: Greenwich sidereal time (IAU 1982) and the IAU 1976 precession.
// Nutation (under 20") is left out.

import type { Vec3 } from './propagate'

const DEG = Math.PI / 180

// (Shared with the app, which turns the launch pad with Earth.)
export { gmstDegrees, precessionToDate, transposeTimes } from '../../../../app/src/time/earthFrame'

export interface LocalState {
  // Geocentric latitude and longitude (degrees, east positive), distance from Earth's centre (km).
  latitude: number
  longitude: number
  radius: number
  // Space-fixed speed (km/s), flight-path angle above the local horizontal and heading east of
  // north (degrees).
  speed: number
  flightPath: number
  heading: number
}

// A state given over the turning Earth, in the frame of the date's mean equator, the Greenwich
// meridian at `gmst` degrees from the equinox.
export function localToInertial({ latitude, longitude, radius, speed, flightPath, heading }: LocalState, gmst: number): { position: Vec3; velocity: Vec3 } {
  const [lat, lon] = [latitude * DEG, (longitude + gmst) * DEG]
  const up: Vec3 = [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)]
  const east: Vec3 = [-Math.sin(lon), Math.cos(lon), 0]
  const north: Vec3 = [-Math.sin(lat) * Math.cos(lon), -Math.sin(lat) * Math.sin(lon), Math.cos(lat)]
  const [g, h] = [flightPath * DEG, heading * DEG]
  const along = (k: number) => speed * (Math.sin(g) * up[k] + Math.cos(g) * (Math.sin(h) * east[k] + Math.cos(h) * north[k]))
  return { position: up.map((value) => value * radius) as Vec3, velocity: [along(0), along(1), along(2)] }
}
