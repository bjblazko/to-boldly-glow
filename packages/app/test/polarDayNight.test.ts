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

// The polar chapter washes the two caps inside the polar circles: the one in the light all day warm,
// the one in the dark all day cool - and nothing between them.
describe("the polar chapter's caps", () => {
  it('tints only beyond the polar circles: the north warm, the south cool', async () => {
    const { SeasonsScene } = await import('../src/learn/seasons/seasonsScene')
    const { POLAR_CIRCLE_LATITUDE_DEGREES: circle } = await import('../src/learn/seasons/overlayGeometry')
    const scene = new SeasonsScene()
    scene.start(0)
    const earth = scene.layout('polar', { sun: () => [0, 0, 0] } as never).planets[0]
    const tints = earth.hemisphereTints!
    expect(tints.fromLatitudeDegrees).toBeCloseTo(circle, 6)
    expect(tints.north[0]).toBeGreaterThan(tints.north[2])
    expect(tints.south[2]).toBeGreaterThan(tints.south[0])
    expect(tints.north[3]).toBeGreaterThan(0.2)
    expect(tints.south[3]).toBeGreaterThan(0.2)
  })

  it('packs where the tint begins as the sine of its latitude (0: the whole hemisphere)', async () => {
    const { packLitBodyUniforms } = await import('../src/bodies/litBodyUniforms')
    const base = { world: mat4.create(), color: [1, 1, 1] as [number, number, number], lightDirection: vec3.fromValues(1, 0, 0), occluders: [], sunRadius: 1, material: (await import('../src/bodies/surfaceMaterial')).surfaceMaterialOf('earth'), timeSeconds: 0, clouds: false }
    const viewpoint = { position: [0, 0, 5], view: mat4.create(), projection: mat4.create() } as never
    const caps = packLitBodyUniforms({ ...base, hemisphereTints: { north: [1, 0.8, 0.3, 0.4], south: [0.2, 0.3, 0.8, 0.4], fromLatitudeDegrees: 66.6 } }, viewpoint)
    expect(caps[71]).toBeCloseTo(Math.sin((66.6 * Math.PI) / 180), 5)
    const halves = packLitBodyUniforms({ ...base, hemisphereTints: { north: [1, 0.8, 0.3, 0.4], south: [0.2, 0.3, 0.8, 0.4] } }, viewpoint)
    expect(halves[71]).toBe(0)
  })
})
