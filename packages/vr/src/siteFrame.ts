import type { Vec3 } from '../../app/src/math/tuples'
import { earthFixedToEcliptic } from '../../app/src/time/earthFrame'
import { sceneToGalactic } from '../../app/src/sky/galacticFrame'
import type { Apollo11Scene } from '../../app/src/missions/apollo11/apollo11Scene'
import { moonAxes64, toMoonFrame } from '../../app/src/missions/apollo11/moonOrientation'
import { siteAxes } from '../../app/src/missions/apollo11/sitePlace'

// The headset app's world: metres from the landing site, x east, y up, z south (Godot's axes).

export const SITE = { latitude: 0.67416, longitude: 23.47314, radiusKm: 1735.47 }
// The moment shown: Aldrin's salute by the flag and what follows, until Armstrong walks off.
export const MOMENT = { from: 110 * 3600 + 10 * 60 + 50, seconds: 70 }

const AXES = siteAxes(SITE)
const dot = (a: readonly number[], b: readonly number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

export const place = (east: number, north: number, height: number): Vec3 => [east, height, -north]

// From the Moon's own axes (site-relative metres or a direction).
export const fromMoon = (v: readonly number[]): Vec3 => place(dot(v, AXES.east), dot(v, AXES.north), dot(v, AXES.up))

// The turn about the vertical that has a model's +Z face `facing` (degrees from north to east).
export const yaw = (facing: number) => ((180 - facing) * Math.PI) / 180

const unit = (v: Vec3): Vec3 => {
  const length = Math.hypot(...v)
  return [v[0] / length, v[1] / length, v[2] / length]
}

// The sky over the site at the scene's moment: where the Sun and Earth stand, and how Earth and the
// stars are turned. The matrices are lists of columns.
export function skyAt(scene: Apollo11Scene) {
  const axes = moonAxes64(scene.julianDay())
  const fromEcliptic = (v: readonly number[]): Vec3 => fromMoon(toMoonFrame(axes, v))
  const site = scene.siteNowKm()
  if (!site) throw new Error('no landing site')
  const earth = scene.earthKm()
  const toEarth: Vec3 = [earth[0] - site[0], earth[1] - site[1], earth[2] - site[2]]
  const earthAxis = earthFixedToEcliptic(scene.julianDay())
  const columns = ([[1, 0, 0], [0, 1, 0], [0, 0, 1]] as Vec3[])
  const g = sceneToGalactic()
  return {
    toSun: fromEcliptic(scene.toSun),
    toEarth: fromEcliptic(unit(toEarth)),
    earthRadius: Math.asin(6371 / Math.hypot(...toEarth)),
    // Earth's own axes (Greenwich, 90 degrees east, north pole) as they stand over the site.
    earthAxes: columns.map((c) => fromEcliptic(earthAxis(c))),
    // The galaxy's axes (its centre, 90 degrees along it, its pole).
    galacticAxes: [0, 1, 2].map((row) => fromEcliptic([g[row], g[3 + row], g[6 + row]])),
    fromEcliptic,
  }
}
