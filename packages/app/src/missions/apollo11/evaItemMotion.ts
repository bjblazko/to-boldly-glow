import type { Crew, EvaItem } from './evaTimeline'

// How the things of the moonwalk come to stand where they stand (evaTimeline.ts's ITEM_PLACES), from
// the Apollo Lunar Surface Journal's account (facts only; the seconds APPROX): carried out from
// Eagle by one of the two and set down; the flag's staff pushed into the ground, its crossbar pulled
// out and the cloth with it; the solar wind collector's staff pushed in and its foil unrolled - and
// rolled up again before it went back in; the seismometer's solar panels unfolded. Each thing's
// parts in the model (the data pipeline's evaItems.ts): the staff and what unfolds from it apart.

const T = (hours: number, minutes: number, seconds = 0) => hours * 3600 + minutes * 60 + seconds

export const ITEM_PARTS = ['flag', 'flagCloth', 'tv', 'swc', 'swcFoil', 'psep', 'psepPanels', 'lrrr'] as const
export type ItemPart = (typeof ITEM_PARTS)[number]

export const PART_OF: Record<ItemPart, EvaItem> = { flag: 'flag', flagCloth: 'flag', tv: 'tv', swc: 'swc', swcFoil: 'swc', psep: 'psep', psepPanels: 'psep', lrrr: 'lrrr' }

interface Motion {
  // Who carries it out (from `carried`) to where it is set down (from `placed`, as he stands there).
  carrier: Crew
  carried: number
  placed: number
  // Seconds it takes to set it down (after `placed`); pushed into the ground (seconds, m it goes down).
  settle: number
  sink?: { seconds: number; depth: number }
  // Its unfolding part opening out (from, seconds); taken in again (gone at, seconds rolled up
  // before).
  unfold?: { from: number; seconds: number }
  removed?: { at: number; seconds: number }
}

export const ITEM_MOTION: Record<EvaItem, Motion> = {
  tv: { carrier: 'armstrong', carried: T(109, 55), placed: T(109, 59, 40), settle: 3 },
  swc: { carrier: 'aldrin', carried: T(110, 2, 30), placed: T(110, 3, 40), settle: 2, sink: { seconds: 8, depth: 0.2 }, unfold: { from: T(110, 4), seconds: 25 }, removed: { at: T(111, 26, 24), seconds: 40 } },
  flag: { carrier: 'armstrong', carried: T(110, 8, 30), placed: T(110, 9, 10), settle: 2, sink: { seconds: 55, depth: 0.35 }, unfold: { from: T(110, 10, 5), seconds: 30 } },
  psep: { carrier: 'aldrin', carried: T(110, 54), placed: T(110, 55, 42), settle: 4, unfold: { from: T(110, 56), seconds: 20 } },
  lrrr: { carrier: 'armstrong', carried: T(110, 55, 30), placed: T(110, 59, 15), settle: 4 },
}

// Where a thing is held, its foot in the carrier's own frame (m: left, up, forward): the packages
// before him at the hands' height, the staffs upright before him.
export const CARRY_AT: Record<EvaItem, [number, number, number]> = {
  tv: [0, 0.3, 0.55],
  swc: [0, 0.32, 0.42],
  flag: [0, 0.3, 0.42],
  psep: [0, 0.42, 0.55],
  lrrr: [0, 0.55, 0.5],
}

export interface ItemState {
  // Held (1), set down (0), or on its way down (between).
  held: number
  // How far it still stands out of the ground (m), and how far open its unfolding part is (0 to 1).
  raised: number
  open: number
}

const smooth = (x: number) => {
  const s = Math.min(1, Math.max(0, x))
  return s * s * (3 - 2 * s)
}

// A thing's state at a moment, or null while it is not out.
export function itemState(item: EvaItem, get: number): ItemState | null {
  const m = ITEM_MOTION[item]
  if (get < m.carried || (m.removed && get >= m.removed.at)) return null
  // Set down once the carrier stands at his spot, turned to it (evaTimeline.ts): over `settle` after.
  const held = 1 - smooth((get - m.placed) / m.settle)
  const raised = m.sink ? m.sink.depth * (1 - smooth((get - m.placed) / m.sink.seconds)) : 0
  const opened = m.unfold ? smooth((get - m.unfold.from) / m.unfold.seconds) : 1
  const closed = m.removed ? smooth((get - (m.removed.at - m.removed.seconds)) / m.removed.seconds) : 0
  return { held, raised, open: opened * (1 - closed) }
}
