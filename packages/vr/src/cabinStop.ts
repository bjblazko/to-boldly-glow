import { type Box, CABIN_BOXES, type CabinStop, COLUMBIA_STOPS, cornersOf, EAGLE_STOPS, lookedAt } from '../../app/src/learn/apollo/cabinStops'
import { nameSpots, type Rect } from '../../app/src/learn/vehicle/nameSpots'
import type { Vec3 } from '../../app/src/math/tuples'

// A stop of the tours on board, for the headset: where the eyes are, and the glowing frames as lines
// in the room - each flat before its thing, turned to the eye (the web app draws them on the screen).

export type Labels = Record<string, string>

interface Frame {
  points: Vec3[]
  label: string
  // Where the middle of its name stands, and how far the frame is from the eye (m).
  at: Vec3
  far: number
}

const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (a: Vec3): Vec3 => {
  const length = Math.hypot(...a)
  return [a[0] / length, a[1] / length, a[2] / length]
}
const middleOf = ([low, high]: Box): Vec3 => [(low[0] + high[0]) / 2, (low[1] + high[1]) / 2, (low[2] + high[2]) / 2]

// Never drawn nearer than this (m); room round the thing, the least half side and the corners' radius,
// at one metre away.
const NEAREST = 0.27
const MARGIN = 0.016
const LEAST = 0.03
const CORNER = 0.02
const CORNER_STEPS = 5

// A rectangle's outline with round corners, closed.
function outline(half: [number, number], round: number): [number, number][] {
  const corners = [[1, 1], [-1, 1], [-1, -1], [1, -1]]
  const points = corners.flatMap(([sx, sy], quarter) =>
    Array.from({ length: CORNER_STEPS + 1 }, (_, i): [number, number] => {
      const angle = (quarter + i / CORNER_STEPS) * (Math.PI / 2)
      return [sx * (half[0] - round) + Math.cos(angle) * round, sy * (half[1] - round) + Math.sin(angle) * round]
    }),
  )
  return [...points, points[0]]
}

export function frameBefore(eye: Vec3, up: Vec3, box: Box): Omit<Frame, 'label' | 'at'> {
  const ahead = unit(minus(middleOf(box), eye))
  const right = unit(cross(ahead, up))
  const over = cross(right, ahead)
  const seen = cornersOf(box).map((corner) => minus(corner, eye))
  const far = Math.max(NEAREST, Math.min(...seen.map((way) => dot(way, ahead))))
  const across = (axis: Vec3) => seen.map((way) => dot(way, axis) / Math.max(dot(way, ahead), 0.05))
  const span = (axis: Vec3) => {
    const [low, high] = [Math.min(...across(axis)), Math.max(...across(axis))]
    return { middle: (low + high) / 2, half: Math.max(LEAST, (high - low) / 2 + MARGIN) }
  }
  const [x, y] = [span(right), span(over)]
  const place = (u: number, v: number) => [0, 1, 2].map((k) => Math.round((eye[k] + far * (ahead[k] + u * right[k] + v * over[k])) * 1e4) / 1e4) as Vec3
  const points = outline([x.half, y.half], CORNER).map(([u, v]) => place(x.middle + u, y.middle + v))
  return { points, far }
}

// The names' height and a letter's width, and the room between frame and name, at one metre away
// (cabin_stop.gd writes them so).
const NAME_HIGH = 0.045
const LETTER = 0.02
const GAP = 0.01

// Where the frames' names stand, set out on a plane before the eyes at one metre.
function namesAt(eye: Vec3, look: Vec3, up: Vec3, frames: Omit<Frame, 'at'>[]): Vec3[] {
  const ahead = unit(minus(look, eye))
  const right = unit(cross(ahead, up))
  const over = cross(right, ahead)
  const onPlane = (points: Vec3[]): Rect => {
    const ways = points.map((point) => minus(point, eye))
    const [xs, ys] = [right, over].map((axis) => ways.map((way) => dot(way, axis) / Math.max(dot(way, ahead), 0.05)))
    return { left: Math.min(...xs), top: -Math.max(...ys), width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys) }
  }
  const spots = nameSpots(frames.map(({ points, label }) => ({ frame: onPlane(points), width: label.length * LETTER, height: NAME_HIGH })), GAP)
  return spots.map(({ left, top, width, height }, i) => {
    const way = unit([0, 1, 2].map((k) => ahead[k] + (left + width / 2) * right[k] - (top + height / 2) * over[k]) as Vec3)
    return [0, 1, 2].map((k) => Math.round((eye[k] + frames[i].far * way[k]) * 1e4) / 1e4) as Vec3
  })
}

export function cabinStop(vehicle: string, id: string, labels: Labels) {
  const craft = vehicle as 'eagle' | 'columbia'
  const stop = ({ eagle: EAGLE_STOPS, columbia: COLUMBIA_STOPS }[craft] as Record<string, CabinStop<string>>)[id]
  const upright = craft === 'eagle' || stop.upright === true
  const up: Vec3 = upright ? [0, 1, 0] : [0, 0, 1]
  const look = lookedAt(craft, stop)
  const framed = stop.frames.map((name) => ({ ...frameBefore(stop.eye, up, CABIN_BOXES[craft][name]), label: labels[name] ?? name }))
  const spots = namesAt(stop.eye, look, up, framed)
  return { eye: stop.eye, look, upright, frames: framed.map((frame, i): Frame => ({ ...frame, at: spots[i] })) }
}
