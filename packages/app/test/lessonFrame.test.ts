import { mat4, vec4 } from 'gl-matrix'
import { describe, expect, it } from 'vitest'
import { perspectiveProjection } from '../src/camera/viewpoint'
import { besideColumnShift, fitToRegion, hasSidePanel, sceneRegion } from '../src/learn/lessonFrame'

describe('where a lesson scene goes', () => {
  it('puts the panel in a column on wide landscape screens, above the bar elsewhere', () => {
    expect(hasSidePanel(1280, 800)).toBe(true)
    expect(hasSidePanel(1920, 1080)).toBe(true)
    expect(hasSidePanel(820, 1180)).toBe(false) // a tablet upright
    expect(hasSidePanel(390, 844)).toBe(false) // a phone
    expect(hasSidePanel(1000, 1000)).toBe(false) // square: the column would squeeze the scene
  })

  it('leaves the scene the screen left of the column, down to the bar', () => {
    const side = sceneRegion(1280, 800)
    expect(side.right * 1280).toBeLessThan(1280 - 380)
    expect(side.bottom * 800).toBeLessThan(800 - 101)
    const stacked = sceneRegion(390, 844)
    expect([stacked.left, stacked.right]).toEqual([0, 1])
    expect(stacked.bottom * 844).toBeLessThan(844 - 101)
  })

  it('puts the content’s middle in the middle of the region, at any shift', () => {
    const region = sceneRegion(1280, 800)
    const content = { top: 30, bottom: -10, halfWidth: 5 }
    const { radius, lensShift } = fitToRegion(content, { region, aspect: 1.6, fov: Math.PI / 4 }, 100, 2)
    // The camera looks along -Z at the target (the origin) from `radius` away.
    const view = mat4.lookAt(mat4.create(), [0, 0, radius], [0, 0, 0], [0, 1, 0])
    const clip = vec4.transformMat4(vec4.create(), [0, (content.top + content.bottom) / 2, 0, 1], mat4.multiply(mat4.create(), perspectiveProjection(1.6, 1, lensShift), view))
    const [x, y] = [clip[0] / clip[3], clip[1] / clip[3]]
    expect((x + 1) / 2).toBeCloseTo((region.left + region.right) / 2, 6)
    expect((1 - y) / 2).toBeCloseTo((region.top + region.bottom) / 2, 6)
    expect(radius).toBeGreaterThanOrEqual(100)
  })

  it('moves a self-framing scene (a mission tour) left of the column, and leaves it be without one', () => {
    expect(besideColumnShift(1280, 800).x).toBeLessThan(-0.2)
    expect(besideColumnShift(390, 844)).toEqual({ x: 0, y: 0 })
  })
})

describe("a tour's room on the screen", () => {
  it('beside the side column and above the bar: the lens shift centres the picture there, the shot composes in it', async () => {
    const { tourRoom, sceneRegion } = await import('../src/learn/lessonFrame')
    const room = tourRoom(1280, 720, false, 64)
    const region = sceneRegion(1280, 720, 64)
    expect(room.lensShift.x).toBeCloseTo(region.left + region.right - 1, 6)
    expect(room.lensShift.y).toBeCloseTo(1 - (region.top + region.bottom), 6)
    expect(room.visible.half[0]).toBeCloseTo(region.right - region.left, 6)
    expect(room.visible.half[1]).toBeCloseTo(region.bottom - region.top, 6)
    // The shift brings the free part's middle to the picture's: composed there, it shows there.
    expect(room.visible.centre[0]).toBeCloseTo(0, 6)
  })

  it('with the interface hidden: the whole picture, no shift', async () => {
    const { tourRoom } = await import('../src/learn/lessonFrame')
    const room = tourRoom(1280, 720, true, 64)
    expect(room.visible).toEqual({ centre: [0, 0], half: [1, 1] })
    expect(room.lensShift).toEqual({ x: 0, y: 0 })
  })
})
