import { mat4, vec3 } from 'gl-matrix'
import { describe, expect, it } from 'vitest'
import { exploreLayout } from '../src/scene/exploreLayout'
import type { PlanetPose, SceneLayout } from '../src/scene/sceneLayout'
import { ephemerisAt } from '../src/time/ephemeris'

const DEG = 180 / Math.PI
const layoutAt = (date: string): SceneLayout => exploreLayout(ephemerisAt(new Date(date)), 0, true)
const earthIn = (layout: SceneLayout): PlanetPose => layout.planets.find(({ definition }) => definition.id === 'earth')!
const wrapped = (degrees: number) => ((((degrees + 180) % 360) + 360) % 360) - 180

// How far east of the Sun the Moon stands as seen from Earth (0: new, 180: full).
function moonAge(date: string): number {
  const layout = layoutAt(date)
  const earth = earthIn(layout).position
  const moon = layout.moons.find(({ definition }) => definition.id === 'moon')!.position
  return (Math.atan2(moon[1] - earth[1], moon[0] - earth[0]) - Math.atan2(-earth[1], -earth[0])) * DEG
}

// The longitude the Sun stands over (degrees east).
function subsolarLongitude(date: string): number {
  const earth = earthIn(layoutAt(date))
  const turned = mat4.multiply(mat4.create(), earth.tilt, mat4.fromZRotation(mat4.create(), earth.spinRadians))
  const sun = vec3.transformMat4(vec3.create(), vec3.negate(vec3.create(), earth.position), mat4.invert(mat4.create(), turned)!)
  // The mesh has longitude 0 on -Y.
  return wrapped(Math.atan2(sun[1], sun[0]) * DEG + 90)
}

describe('the real sky on a date', () => {
  // Solar eclipses are new moons; 8 degrees: the Moon's orbit is a circle here.
  it.each([
    ['1969-07-14T14:12:00Z', 0],
    ['2026-08-12T17:37:00Z', 0],
    ['2027-08-02T10:05:00Z', 0],
    ['2026-12-24T01:28:00Z', 180],
  ])('has the Moon in its phase on %s', (date, age) => {
    expect(Math.abs(wrapped(moonAge(date) - age))).toBeLessThan(8)
  })

  // At noon UTC the Sun stands over Greenwich, but for the equation of time (under 17 minutes, 4.2 degrees).
  it.each(['1969-07-16T12:00:00Z', '2000-01-01T12:00:00Z', '2027-01-01T12:00:00Z', '2027-06-21T12:00:00Z', '2050-04-15T12:00:00Z'])('has noon at Greenwich at 12 UTC on %s', (date) => {
    expect(Math.abs(subsolarLongitude(date))).toBeLessThan(4.5)
  })
})
