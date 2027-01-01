import { projectToCss, type Viewpoint } from '../../camera/viewpoint'
import type { Vec3 } from '../../math/tuples'
import { nameSpots, type Rect } from './nameSpots'

export interface FramedThing {
  corners: Vec3[]
  label: string
}

// Room between a thing and its frame, and the smallest frame (CSS pixels): a switch is only a few
// pixels large.
const MARGIN = 8
const LEAST = 34

// A name's height, a letter's width, the room at its sides and between it and its frame, as
// voyager.css writes it (CSS pixels).
const NAME_HIGH = 22
const LETTER = 7.4
const SIDES = 16
const GAP = 6
const BORDER = 2

// Around all that is seen of a thing's corners; null once one is behind the camera.
export function frameAround(corners: readonly Vec3[], viewpoint: Viewpoint): Rect | null {
  const { view } = viewpoint
  // Before the camera a point's view-space z is negative.
  if (corners.some(([x, y, z]) => view[2] * x + view[6] * y + view[10] * z + view[14] >= 0)) return null
  const seen = corners.map((corner) => projectToCss(viewpoint, corner))
  const [xs, ys] = [seen.map(({ x }) => x), seen.map(({ y }) => y)]
  const [x, y] = [Math.min(...xs), Math.min(...ys)]
  const width = Math.max(LEAST, Math.max(...xs) - x + 2 * MARGIN)
  const height = Math.max(LEAST, Math.max(...ys) - y + 2 * MARGIN)
  return { left: (x + Math.max(...xs) - width) / 2, top: (y + Math.max(...ys) - height) / 2, width, height }
}

// The glowing frames round the controls a tour on board tells about, each with its name.
export class CabinFrames {
  private readonly frames: HTMLElement[] = []

  constructor(private readonly layer: HTMLElement) {}

  show(things: readonly FramedThing[], viewpoint: Viewpoint | null): void {
    const rects = things.map(({ corners }) => viewpoint && frameAround(corners, viewpoint))
    const seen = things.flatMap(({ label }, i) => (rects[i] ? [{ label, frame: rects[i] }] : []))
    const spots = nameSpots(
      seen.map(({ label, frame }) => ({ frame, width: label.length * LETTER + SIDES, height: NAME_HIGH })),
      GAP,
      { left: 0, top: 0, width: this.layer.clientWidth || window.innerWidth, height: window.innerHeight },
    )
    seen.forEach(({ label, frame }, i) => this.place(this.frame(i), label, frame, spots[i]))
    for (const frame of this.frames.slice(seen.length)) frame.hidden = true
  }

  private place(frame: HTMLElement, label: string, rect: Rect, spot: Rect): void {
    const name = frame.firstElementChild as HTMLElement
    frame.hidden = false
    if (name.textContent !== label) name.textContent = label
    for (const side of ['left', 'top', 'width', 'height'] as const) frame.style[side] = `${rect[side]}px`
    name.style.left = `${spot.left + spot.width / 2 - rect.left - BORDER}px`
    name.style.top = `${spot.top - rect.top - BORDER}px`
  }

  private frame(i: number): HTMLElement {
    if (!this.frames[i]) {
      const frame = Object.assign(document.createElement('div'), { className: 'cabin-frame', hidden: true })
      frame.append(document.createElement('span'))
      this.layer.append(frame)
      this.frames[i] = frame
    }
    return this.frames[i]
  }
}
