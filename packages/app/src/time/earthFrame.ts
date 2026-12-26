// The turning Earth against the stars: Greenwich sidereal time (IAU 1982), the IAU 1976 precession
// from the mean equator of J2000 to a date's, and the ecliptic of J2000 (the frame of the planets'
// positions). Nutation (under 20") is left out. Shared with the data pipeline's trajectories.

type Vec3 = [number, number, number]

const DEG = Math.PI / 180
const OBLIQUITY = 23.4392911 * DEG

// Greenwich mean sidereal time, degrees, at a Julian day (UT).
export function gmstDegrees(julianDay: number): number {
  const t = (julianDay - 2451545.0) / 36525
  const theta = 280.46061837 + 360.98564736629 * (julianDay - 2451545.0) + 0.000387933 * t * t - (t * t * t) / 38710000
  return ((theta % 360) + 360) % 360
}

// The precession matrix (row-major) taking J2000 coordinates to the mean equator and equinox of a
// date (TT, taken here as UT: the minute's difference is far below what matters).
export function precessionToDate(julianDay: number): number[] {
  const t = (julianDay - 2451545.0) / 36525
  const arc = (seconds: number) => (seconds / 3600) * DEG
  const zeta = arc(2306.2181 * t + 0.30188 * t * t + 0.017998 * t ** 3)
  const z = arc(2306.2181 * t + 1.09468 * t * t + 0.018203 * t ** 3)
  const theta = arc(2004.3109 * t - 0.42665 * t * t - 0.041833 * t ** 3)
  const [cz, sz, cZ, sZ, ct, st] = [Math.cos(zeta), Math.sin(zeta), Math.cos(z), Math.sin(z), Math.cos(theta), Math.sin(theta)]
  return [
    cz * ct * cZ - sz * sZ, -sz * ct * cZ - cz * sZ, -st * cZ,
    cz * ct * sZ + sz * cZ, -sz * ct * sZ + cz * cZ, -st * sZ,
    cz * st, -sz * st, ct,
  ]
}

// A row-major 3x3 matrix's transpose applied to a vector (the inverse of a rotation).
export function transposeTimes(m: number[], [x, y, z]: Vec3): Vec3 {
  return [m[0] * x + m[3] * y + m[6] * z, m[1] * x + m[4] * y + m[7] * z, m[2] * x + m[5] * y + m[8] * z]
}

// Earth's mean equator of J2000 to the ecliptic of J2000.
export function toEcliptic([x, y, z]: Vec3): Vec3 {
  return [x, Math.cos(OBLIQUITY) * y + Math.sin(OBLIQUITY) * z, -Math.sin(OBLIQUITY) * y + Math.cos(OBLIQUITY) * z]
}

// A vector fixed to the turning Earth (x to Greenwich on the equator, z to the north pole) as it
// stands among the stars (ecliptic J2000) at a Julian day.
export function earthFixedToEcliptic(julianDay: number): (v: Vec3) => Vec3 {
  const angle = gmstDegrees(julianDay) * DEG
  const [c, s] = [Math.cos(angle), Math.sin(angle)]
  const precession = precessionToDate(julianDay)
  return ([x, y, z]) => toEcliptic(transposeTimes(precession, [c * x - s * y, s * x + c * y, z]))
}
