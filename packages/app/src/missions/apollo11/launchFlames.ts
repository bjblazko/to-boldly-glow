import type { Puff } from './launchExhaust'
import { HARDSTAND_M, LAUNCHER_BOTTOM_M, LAUNCHER_DECK_M } from './launchSite'

// The F-1s' fire where it leaves the pad, as a stream rather than single puffs: from ignition the
// exhaust driven down onto the flame deflector and out of the flame trench's two ends, north and
// south - a roaring jet along the ground, cooling into the smoke behind it - until the rocket has
// climbed so high its exhaust no longer reaches into the trench; after liftoff the exhaust striking
// the launcher's deck, fire spreading across it for some seconds. Each stream is a ring of puffs
// born one after another for good (a puff reborn at the mouth when it has burnt out), so it never
// starts or stops in jumps; its strength follows the engines and the height. Speeds, sizes and times
// APPROX, from the launch films. In the launcher's frame (m: x west, y up from its underside, z north).

const IGNITION = -8.9
const LIFTOFF = 0.63
const TRENCH_ENDS = { north: 45, south: -95 }
const MOUTH_M = HARDSTAND_M - 8
const WIND_NORTH = 3.3
const SOOT: [number, number, number] = [0.42, 0.37, 0.33]
// How long the eye smears a moving flame over (s): the jet a streak along its way (APPROX: a film's
// half-open shutter at 24 frames, and the glow's afterimage).
const SMEAR = 0.16

interface Stream {
  // How many puffs it has, how long each burns (s) and its first seed (their billows' patterns).
  puffs: number
  life: number
  seed: number
  strength: (get: number) => number
  // Where a puff is `age` seconds after its birth: east, north, up (m over the sea); its numbers.
  place: (age: number, r: number[]) => [number, number, number]
  size: (age: number) => number
}

const smooth = (from: number, to: number, x: number) => {
  const s = Math.min(1, Math.max(0, (x - from) / (to - from)))
  return s * s * (3 - 2 * s)
}

// How far a jet thrown out at `speed` has gone after `age` seconds, the air slowing it.
const thrown = (speed: number, age: number, slowing: number) => speed * slowing * (1 - Math.exp(-age / slowing))

// The engines coming up to thrust over their start; the trench fed until the rocket is some 60 m up
// (about 8 s after liftoff), fading as it climbs.
const engines = (get: number) => smooth(IGNITION, IGNITION + 3, get)
const intoTrench = (get: number) => engines(get) * (1 - smooth(LIFTOFF + 4, LIFTOFF + 10, get))

function trench(north: boolean, seed: number): Stream {
  const end = north ? TRENCH_ENDS.north : TRENCH_ENDS.south
  // The deflector's wedge splits the exhaust; the north side the larger share (as the smoke has it).
  const share = north ? 1 : 0.85
  return {
    puffs: 110,
    life: 1.7,
    seed,
    strength: (get) => intoTrench(get) * share,
    place: (age, r) => {
      const out = thrown(95 + r[0] * 35, age, 1.0)
      const aside = (r[1] - 0.5) * (6 + age * 22)
      const rise = 1 + age * age * (4 + r[2] * 4)
      return [aside, end + (north ? out : -out) + WIND_NORTH * age, MOUTH_M + rise]
    },
    size: (age) => 4 + 17 * Math.pow(age, 0.9),
  }
}

// After liftoff the exhaust strikes the deck round its hole and spreads out over it.
const deck: Stream = {
  puffs: 90,
  life: 0.9,
  seed: 1000,
  strength: (get) => smooth(LIFTOFF, LIFTOFF + 1.2, get) * (1 - smooth(LIFTOFF + 3, LIFTOFF + 8, get)),
  place: (age, r) => {
    const angle = r[0] * Math.PI * 2
    const out = 6 + thrown(45 + r[1] * 20, age, 0.6)
    return [Math.sin(angle) * out, Math.cos(angle) * out, LAUNCHER_DECK_M + 1.5 + age * (3 + r[2] * 4)]
  },
  size: (age) => 2 + 10 * Math.pow(age, 0.9),
}

export const STREAMS: Stream[] = [trench(true, 800), trench(false, 900), deck]
export const FLAME_PUFFS = STREAMS.reduce((sum, stream) => sum + stream.puffs, 0)

// A puff's own numbers, the same every time.
const numbers = (seed: number) => [0, 1, 2].map((k) => {
  const x = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453
  return x - Math.floor(x)
})

function flamePuff(stream: Stream, j: number, get: number): Puff | null {
  // Born at a steady beat, each puff its turn: the age within its life now.
  const offset = (j / stream.puffs) * stream.life
  const age = (((get - IGNITION - offset) % stream.life) + stream.life) % stream.life
  const born = get - age
  const strength = stream.strength(born)
  if (born < IGNITION || strength <= 0.01) return null
  const r = numbers(stream.seed + j)
  const [east, north, up] = stream.place(age, r)
  const [e1, n1, u1] = stream.place(age + SMEAR, r)
  const left = 1 - age / stream.life
  // Fire hot at the mouth, burning out as it slows and cools; turning to soot behind.
  const fire = Math.pow(left, 1.5) * strength
  const cover = Math.min(1, age / 0.05) * (0.85 - 0.25 * (1 - left)) * strength * Math.min(1, left * 4)
  const streak: [number, number, number] = [-(e1 - east), u1 - up, n1 - north]
  return { at: [-east, up - LAUNCHER_BOTTOM_M, north], size: stream.size(age) * (0.8 + r[2] * 0.4), colour: SOOT, cover, fire, seed: stream.seed + j, streak }
}

// The fire's puffs at a mission time.
export function flamesAt(get: number): Puff[] {
  if (get < IGNITION || get > LIFTOFF + 12) return []
  return STREAMS.flatMap((stream) => Array.from({ length: stream.puffs }, (_, j) => flamePuff(stream, j, get)).filter((puff): puff is Puff => puff !== null))
}
