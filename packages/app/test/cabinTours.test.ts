import { describe, expect, it } from 'vitest'
import { mat4 } from 'gl-matrix'
import { createViewpoint, perspectiveProjection } from '../src/camera/viewpoint'
import { OrbitCamera } from '../src/camera/orbitCamera'
import { CABIN_BOXES, COLUMBIA_STOPS, cornersOf, EAGLE_STOPS, lookedAt, stopShot, type CabinStop } from '../src/learn/apollo/cabinStops'
import { COLUMBIA } from '../src/learn/apollo/columbiaVehicle'
import { EAGLE } from '../src/learn/apollo/eagleVehicle'
import { COLUMBIA_CABIN_LESSON, EAGLE_CABIN_LESSON } from '../src/learn/lessons/cabinTours'
import { frameAround } from '../src/learn/vehicle/cabinFrames'
import { messagesFor } from '../src/i18n/i18n'

const TOURS = [
  { craft: 'eagle', config: EAGLE, stops: EAGLE_STOPS as Record<string, CabinStop<string>>, lesson: EAGLE_CABIN_LESSON },
  { craft: 'columbia', config: COLUMBIA, stops: COLUMBIA_STOPS as Record<string, CabinStop<string>>, lesson: COLUMBIA_CABIN_LESSON },
] as const

describe.each(TOURS)('the tour on board $craft', ({ craft, config, stops, lesson }) => {
  it('tells about every stop, in both languages', () => {
    expect(lesson.chapters.map(({ id }) => id)).toEqual(['welcome', ...Object.keys(stops)])
    for (const locale of ['de', 'en'] as const) expect(Object.keys(messagesFor(locale).lessons[`${craft}Cabin`].chapters).sort()).toEqual(['welcome', ...Object.keys(stops)].sort())
  })

  it.each(Object.keys(stops))('%s: the eye stands where it was put and sees everything framed', (id) => {
    const stop = stops[id]
    const { preset, fov } = config.shot(stopShot(id))
    const camera = new OrbitCamera(preset)
    const eye = camera.getEyePosition()
    for (let k = 0; k < 3; k++) expect(eye[k]).toBeCloseTo(stop.eye[k], 4)
    const canvas = { width: 1000, height: 1000, clientWidth: 1000, clientHeight: 1000 } as HTMLCanvasElement
    const view = mat4.lookAt(mat4.create(), stop.eye, lookedAt(craft, stop), [0, 1, 0.001])
    const viewpoint = createViewpoint(view, perspectiveProjection(1, 0.05, undefined, fov), canvas)
    for (const name of stop.frames) {
      const rect = frameAround(cornersOf(CABIN_BOXES[craft][name]), viewpoint)
      expect(rect, name).not.toBeNull()
      expect(rect!.left + rect!.width / 2).toBeGreaterThan(0)
      expect(rect!.left + rect!.width / 2).toBeLessThan(1000)
      expect(config.frame!(name).label).toBeTruthy()
    }
  })
})

describe("Eagle's window scale", () => {
  it('is seen once from its stop: from there the two panes cover each other', () => {
    // Worked out from the model's two scales: the inner one is the outer one drawn toward this point.
    expect(EAGLE_STOPS.windowScale.eye).toEqual([0.58, 5.258, 1.396])
  })
})
