import { describe, expect, it } from 'vitest'
import { CABIN_BOXES, COLUMBIA_STOPS, cornersOf, EAGLE_STOPS } from '../../app/src/learn/apollo/cabinStops'
import { cabinStop } from '../src/cabinStop'

const ALL = [...Object.entries(EAGLE_STOPS).map(([id, stop]) => ['eagle', id, stop] as const), ...Object.entries(COLUMBIA_STOPS).map(([id, stop]) => ['columbia', id, stop] as const)]

describe('the stops on board, for the headset', () => {
  it.each(ALL)('%s %s: each frame is closed, before the eye, not too near, and round its thing', (craft, id, { eye, frames }) => {
    const made = cabinStop(craft, id, { [frames[0]]: 'Name' })
    expect(made.frames).toHaveLength(frames.length)
    expect(made.frames[0].label).toBe('Name')
    made.frames.forEach(({ points, far }, i) => {
      expect(points.at(-1)).toEqual(points[0])
      expect(far).toBeGreaterThanOrEqual(0.27)
      const box = CABIN_BOXES[craft][frames[i]]
      const middle = [0, 1, 2].map((k) => (box[0][k] + box[1][k]) / 2)
      // Seen from the eye, no corner of the thing lies farther from its middle than the frame's farthest point.
      const angle = (to: readonly number[]) => {
        const [a, b] = [to, middle].map((p) => p.map((v, k) => v - eye[k]))
        return Math.acos(Math.min(1, (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / Math.hypot(...a) / Math.hypot(...b)))
      }
      const widest = Math.max(...points.map(angle))
      for (const corner of cornersOf(box)) expect(angle(corner)).toBeLessThan(widest + 0.02)
    })
  })
})
