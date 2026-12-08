import { mat4, vec3 } from 'gl-matrix'
import { describe, expect, it } from 'vitest'
import { latitudeCirclePoints, latitudeMarkerCenter, POLAR_CIRCLE_LATITUDE_DEGREES, spunLongitude } from '../src/learn/seasons/overlayGeometry'
import { seasonalPoleDirection } from '../src/learn/seasons/seasonalPole'
import { EARTH_STAGED_POSITION } from '../src/learn/seasons/seasonsScene'
import { axisAlignmentRotation } from '../src/solarSystem/poleOrientation'
import { tiltedFrameMatrix } from '../src/scene/sceneLayout'

describe('the polar circles', () => {
  it('lie at 90 - 23.4 degrees from the equator', () => {
    expect(POLAR_CIRCLE_LATITUDE_DEGREES).toBeCloseTo(66.6, 6)
  })

  it('latitudeCirclePoints traces a closed ring at the given latitude', () => {
    const points = latitudeCirclePoints(mat4.create(), 1, 60, 32)
    expect(points.length).toBe(33 * 3)
    for (let i = 0; i <= 32; i++) {
      expect(points[i * 3 + 2]).toBeCloseTo(Math.sin(Math.PI / 3), 5)
      expect(Math.hypot(points[i * 3], points[i * 3 + 1])).toBeCloseTo(0.5, 5)
    }
    expect(points[0]).toBeCloseTo(points[32 * 3], 5)
  })
})

// At the June solstice (phase 0) a place inside the Arctic circle stays in sunlight all the way
// round one turn of Earth, and one inside the Antarctic circle stays in the dark - what the polar
// chapter's markers, turning with the globe, show.
describe('polar day and night at the June solstice', () => {
  const pole = seasonalPoleDirection(0)
  const earth = { position: EARTH_STAGED_POSITION, tilt: axisAlignmentRotation(pole), radius: 1, spinRadians: 0 }
  const world = tiltedFrameMatrix(earth)
  const sunward = vec3.normalize(vec3.create(), vec3.negate(vec3.create(), EARTH_STAGED_POSITION))
  const sunHeight = (latitudeDegrees: number, spin: number) => {
    const at = latitudeMarkerCenter(world, { surfaceRadius: 1, latitudeDegrees, longitudeDegrees: spunLongitude(0, spin) })
    const up = vec3.sub(vec3.create(), at, EARTH_STAGED_POSITION)
    return vec3.dot(up, sunward)
  }
  const turn = Array.from({ length: 72 }, (_, i) => (i / 72) * 2 * Math.PI)

  it('keeps 80 degrees north in the light and 80 degrees south in the dark through a whole day', () => {
    for (const spin of turn) {
      expect(sunHeight(80, spin)).toBeGreaterThan(0)
      expect(sunHeight(-80, spin)).toBeLessThan(0)
    }
  })

  it('lets 45 degrees north go through day and night', () => {
    const heights = turn.map((spin) => sunHeight(45, spin))
    expect(Math.max(...heights)).toBeGreaterThan(0)
    expect(Math.min(...heights)).toBeLessThan(0)
  })

  it('turns a spot with the globe (spinning by a quarter turn moves it a quarter of the way round)', () => {
    expect(spunLongitude(10, Math.PI / 2)).toBeCloseTo(-80, 6)
  })
})
