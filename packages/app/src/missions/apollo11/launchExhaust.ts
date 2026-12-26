import { FLAME_PUFFS, flamesAt } from './launchFlames'
import { HARDSTAND_M, LAUNCHER_BOTTOM_M, LAUNCHER_DECK_M } from './launchSite'

// What the Saturn V's first stage threw out round the pad: from ignition the F-1s' fire down into
// the flame trench, out of its two ends north and south as flame, then rolling clouds of steam (the
// trench's water) and smoke; after liftoff the exhaust striking the launcher and the hardstand under
// it, spreading out on all sides, until the rocket is high enough (some 15 s). The clouds rise, grow
// and drift north on the morning's wind (from 175 degrees at 6.4 knots, the mission report) and thin
// out over a minute. The fire itself is launchFlames.ts's streams. Each a soft puff with its own random numbers; speeds and sizes APPROX, from the
// launch films. In the launcher's frame (m: x west, y up from its underside, z north).

export interface Puff {
  at: [number, number, number]
  size: number
  // Its own colour, how much of the picture behind it covers (0 to 1), and its fire's glow.
  colour: [number, number, number]
  cover: number
  fire: number
  // Which it is, the same from frame to frame: its billows' pattern (launchExhaustRenderer.ts).
  seed?: number
  // How far it moves while the eye takes it in (m, the launcher's frame): a fast one drawn as a
  // streak along its way - the jet's blur - not a ball.
  streak?: [number, number, number]
}

const SMOKE_PUFFS = 720
export const MAX_PUFFS = SMOKE_PUFFS + FLAME_PUFFS
const IGNITION = -8.9
const LIFTOFF = 0.63
const WIND_NORTH = 3.3
const TRENCH_ENDS = { north: 45, south: -95 }
const STEAM: [number, number, number] = [0.82, 0.8, 0.77]
const SMOKE: [number, number, number] = [0.5, 0.45, 0.4]

// The same numbers for a puff every frame.
function random(seed: number): () => number {
  let s = seed * 2654435761 + 1013904223
  return () => {
    s = (s ^ (s >>> 15)) * 2246822519
    s = (s ^ (s >>> 13)) * 3266489917
    s ^= s >>> 16
    return (s >>> 0) / 4294967296
  }
}

// How far a puff thrown out at `speed` has gone after `age` seconds, the air slowing it.
const thrown = (speed: number, age: number, slowing = 2.5) => speed * slowing * (1 - Math.exp(-age / slowing))

interface Birth {
  // Born at (s, mission time); from the trench's ends (0), the deck after liftoff (1), or the
  // deluge water's steam round the launcher's foot (2).
  time: number
  source: 0 | 1 | 2
  numbers: () => number
}

// Half from the trench, most of them in the first seconds of full thrust; a quarter off the deck;
// a quarter the steam.
function birth(i: number): Birth {
  const numbers = random(i + 1)
  const source = ([0, 0, 1, 2] as const)[i % 4]
  if (source === 1) return { time: LIFTOFF + Math.pow(numbers(), 1.4) * 14, source, numbers }
  if (source === 2) return { time: IGNITION + 2 + numbers() * 30, source, numbers }
  return { time: IGNITION + 1.0 + Math.pow(numbers(), 1.8) * 34, source, numbers }
}

// The steam: out from under the launcher's sides, slowly, rising.
function steam(r: () => number, age: number): [number, number, number] {
  const angle = r() * Math.PI * 2
  const out = 24 + r() * 8 + thrown(6 + r() * 6, age, 4)
  return [Math.sin(angle) * out, Math.cos(angle) * out + WIND_NORTH * age, HARDSTAND_M + 2 + age * (1.2 + r() * 1.5)]
}

// East, north, up (m over the sea) of a puff `age` seconds after its birth.
function place(b: Birth, age: number): [number, number, number] {
  const r = b.numbers
  if (b.source === 2) return steam(r, age)
  if (b.source === 0) {
    const north = r() < 0.55
    const out = thrown(55 + r() * 40, age)
    const aside = (r() - 0.5) * (14 + age * 5)
    const rise = 3 + age * (2 + r() * 3) + 0.04 * age * age
    const end = north ? TRENCH_ENDS.north : TRENCH_ENDS.south
    return [aside, end + (north ? out : -out) + WIND_NORTH * age, HARDSTAND_M - 6 + rise]
  }
  const angle = r() * Math.PI * 2
  const out = 18 + thrown(30 + r() * 25, age)
  const rise = 2 + age * (1.5 + r() * 2.5)
  return [Math.sin(angle) * out, Math.cos(angle) * out + WIND_NORTH * age, LAUNCHER_DECK_M + rise]
}

// How strongly the engines burn at a moment (0 to 1): their start, then full.
const burning = (get: number) => Math.min(1, Math.max(0, (get - IGNITION) / 4))

function puffOf(i: number, get: number): Puff | null {
  const b = birth(i)
  const age = get - b.time
  if (age < 0 || burning(b.time) <= 0) return null
  const r = b.numbers
  const [east, north, up] = place(b, age)
  const life = 40 + r() * 35
  // Out of the trench, the smoke gathers behind the fire's jet (launchFlames.ts), not in its mouth.
  const fade = Math.min(1, age / (b.source === 0 ? 1.4 : 0.6)) * Math.max(0, 1 - age / life)
  if (fade <= 0) return null
  const smoky = r()
  const colour = STEAM.map((v, k) => v + (SMOKE[k] - v) * smoky * 0.6) as [number, number, number]
  const size = (b.source === 2 ? 6 : 8) + 9 * Math.pow(age, 0.75) * (0.7 + r() * 0.6)
  return { at: [-east, up - LAUNCHER_BOTTOM_M, north], size, colour, cover: 0.75 * fade, fire: 0 }
}

// The puffs there are at a mission time.
export function exhaustAt(get: number): Puff[] {
  if (get < IGNITION || get > 200) return []
  const puffs: Puff[] = []
  for (let i = 0; i < SMOKE_PUFFS; i++) {
    const puff = puffOf(i, get)
    if (puff) puffs.push({ ...puff, seed: i })
  }
  return [...puffs, ...flamesAt(get)]
}
