// Where the names of framed controls stand, so that neighbours do not write over each other: above
// the frame if there is room, else below, to its right or to its left. Used on the screen and, on the
// plane before the eyes, by the VR app (y down in both).

export interface Rect {
  left: number
  top: number
  width: number
  height: number
}

export interface Named {
  frame: Rect
  // How large the name is.
  width: number
  height: number
}

const overlap = (a: Rect, b: Rect) => a.left < b.left + b.width && b.left < a.left + a.width && a.top < b.top + b.height && b.top < a.top + a.height

const holds = (outer: Rect, inner: Rect) => outer.left <= inner.left && outer.top <= inner.top && outer.left + outer.width >= inner.left + inner.width && outer.top + outer.height >= inner.top + inner.height

function spotsRound({ frame, width, height }: Named, gap: number): Rect[] {
  const centered = { left: frame.left + (frame.width - width) / 2, top: frame.top + (frame.height - height) / 2, width, height }
  return [
    { ...centered, top: frame.top - gap - height },
    { ...centered, top: frame.top + frame.height + gap },
    { ...centered, left: frame.left + frame.width + gap },
    { ...centered, left: frame.left - gap - width },
    // One line farther up or down, over or under a neighbour's name.
    { ...centered, top: frame.top - 2 * (gap + height) },
    { ...centered, top: frame.top + frame.height + 2 * gap + height },
  ]
}

export function nameSpots(things: Named[], gap: number, within?: Rect): Rect[] {
  const placed: Rect[] = []
  things.forEach((thing, i) => {
    // A frame lying round this one (a panel round one of its breakers) does not count as in the way.
    const others = things.filter((other, k) => k !== i && !holds(other.frame, thing.frame)).map(({ frame }) => frame)
    const inside = (spot: Rect) => !within || (spot.left >= within.left && spot.top >= within.top && spot.left + spot.width <= within.left + within.width && spot.top + spot.height <= within.top + within.height)
    const spots = spotsRound(thing, gap)
    placed.push(spots.find((spot) => inside(spot) && ![...others, ...placed].some((taken) => overlap(spot, taken))) ?? spots[0])
  })
  return placed
}
