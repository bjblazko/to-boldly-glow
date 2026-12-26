// Apollo 11's moonwalk in mission time (GET): where Armstrong and Aldrin are and how they stand,
// what they have set up, where they have trodden (spec 2026-11-29-tranquility-base-eva-design.md).
// Places in metres east and north of Eagle's middle on the ground; Eagle's ladder faces west.
// Times from the Apollo Lunar Surface Journal (facts only) and the Mission Report. Places the
// sources give in metres: the laser reflector (LRRR) about 18 m south of the southern footpad, the
// seismometer (PSEP) about 24 m (Pustynski's map, cited by the ALSJ), the TV camera some 12 to
// 18 m to the northwest. The flag, the solar wind collector and every way walked are APPROX.

import { ALDRIN, ARMSTRONG } from './evaCrewKeys'
import { itemState } from './evaItemMotion'

export type Crew = 'armstrong' | 'aldrin'
export const CREW: readonly Crew[] = ['armstrong', 'aldrin']
export type CrewPose = 'stand' | 'walk' | 'climb' | 'carry' | 'salute'
export type EvaItem = 'flag' | 'tv' | 'swc' | 'psep' | 'lrrr'

export type Spot = readonly [east: number, north: number]
// What he is at where he stands (evaMotion.ts moves him so): looking round, kicking the dust,
// looking down at it, taking pictures, scooping a sample, pushing a staff into the ground, pulling
// the flag's crossbar out, reaching into the equipment bay, levelling an experiment, hammering a
// core tube in.
export type Act = 'look' | 'kick' | 'inspect' | 'photo' | 'scoop' | 'plant' | 'extend' | 'reach' | 'level' | 'hammer'
// On the ladder (the height of the feet over the footpad's sole, m) or on the footpad.
type Place = Spot | { ladder: number } | 'pad'

export interface Key {
  get: number
  at: Place
  pose?: CrewPose
  act?: Act
  // How he gets here from the last spot: a lope, or the kangaroo hop.
  gait?: 'hop'
  // Which way he faces (degrees from north toward east) where he stands still.
  facing?: number
}

// Where a crew member is at a moment; under way, how far he has gone on this way (m) and how much
// of his stride he has (0 standing, 1 in full stride: setting off and stopping in between).
export interface Gait {
  travelled: number
  amount: number
  hop?: boolean
}
// `act`: what he is at, and for how long already (s).
export type CrewState = { pose: CrewPose; gait?: Gait; act?: { what: Act; since: number; left: number } } & ({ ladder: number } | { pad: true } | { east: number; north: number; facing: number })

// Eagle's footpad under the ladder (the keys: evaCrewKeys.ts).
export const PAD: Spot = [-4.45, 0]

// Each thing's place and the bearing its own +Z faces (degrees from north toward east; the data
// pipeline built them with +Z to the south): the flag's cloth and the solar wind collector's foil
// face the TV camera and the Sun, the camera's lens (its -Z) Eagle, the reflector's prisms Earth
// in the western sky.
export const ITEM_PLACES: Record<EvaItem, { east: number; north: number; facing: number }> = {
  flag: { east: -8.5, north: 3, facing: 344 },
  tv: { east: -11, north: 12, facing: 317 },
  swc: { east: -3.5, north: 5, facing: 90 },
  lrrr: { east: -3, north: -21, facing: 180 },
  psep: { east: -7, north: -26, facing: 180 },
}

export const CREW_KEYS: Record<Crew, readonly Key[]> = { armstrong: ARMSTRONG, aldrin: ALDRIN }

const isSpot = (place: Place): place is Spot => Array.isArray(place)

// The keys with how each stands where it says not: as he came there (his way from the last spot),
// or as he stood before.
function faced(keys: readonly Key[]): Key[] {
  const out: Key[] = []
  keys.forEach((key, i) => {
    if (key.facing !== undefined || i === 0) return void out.push(key)
    const [before, start] = [out[i - 1], out[i - 1].at === 'pad' ? PAD : out[i - 1].at]
    const moved = isSpot(start) && isSpot(key.at) ? Math.hypot(key.at[0] - start[0], key.at[1] - start[1]) : 0
    const way = moved >= 0.3 ? (Math.atan2((key.at as Spot)[0] - (start as Spot)[0], (key.at as Spot)[1] - (start as Spot)[1]) * 180) / Math.PI : before.facing
    out.push(way === undefined ? key : { ...key, facing: way })
  })
  return out
}
const FACED: Record<Crew, readonly Key[]> = { armstrong: faced(CREW_KEYS.armstrong), aldrin: faced(CREW_KEYS.aldrin) }

// They walked at about a metre a second (a lope); with longer between two spots, he stays at the
// first until he has to set off.
const PACE = 1
const between = (a: number, b: number, f: number) => a + (b - a) * f

// Where he is at `get`, or null while he is inside Eagle.
export function crewAt(crew: Crew, get: number): CrewState | null {
  const keys = FACED[crew]
  const i = keyBefore(keys, get)
  if (i < 0 || i === keys.length - 1) return null
  const [from, to] = [keys[i], keys[i + 1]]
  // Off the footpad onto the ground: the first step.
  const start = from.at === 'pad' && isSpot(to.at) ? PAD : from.at
  if (!isSpot(start) || !isSpot(to.at)) return still(from, to, (get - from.get) / Math.max(1e-6, to.get - from.get))
  return onTheGround(from, to, start, get)
}

// Between two spots: at work at the first until he has to set off, then turning on the spot to his
// way, under way, and turning on the spot to how he will stand.
function onTheGround(from: Key, to: Key, start: Spot, get: number): CrewState {
  const way = wayOf(from, to, start)
  const here = atWork(from, start, way.bearing)
  if (get < way.turns) return from.act ? { ...here, act: { what: from.act, since: get - from.get, left: way.turns - get } } : here
  const carrying = from.pose === 'carry'
  if (get < way.leaves) return turning(start, { from: from.facing ?? way.bearing, to: way.bearing, f: (get - way.turns) / (way.leaves - way.turns) }, carrying)
  if (get < way.arrives) return walking(from, to, start, (get - way.leaves) / Math.max(1e-6, way.arrives - way.leaves))
  return turning(to.at as Spot, { from: way.bearing, to: to.facing ?? way.bearing, f: (get - way.arrives) / Math.max(1e-6, to.get - way.arrives) }, carrying)
}

function atWork(from: Key, [east, north]: Spot, way: number): CrewState {
  return { pose: from.pose ?? 'stand', east, north, facing: from.facing ?? way }
}

// Turning on the spot, a short step every TURN_STEP degrees, at TURN_RATE degrees a second: a
// pressurized suit turns with its feet, not at the waist.
const TURN_RATE = 70
const TURN_STEP = 40
const signedTurn = (from: number, to: number) => ((((to - from) % 360) + 540) % 360) - 180

// When he starts turning to his way, sets off on it and gets there (his last turn after): the time
// it all takes taken from before the next key, squeezed if there is not that much.
function wayOf(from: Key, to: Key, start: Spot): { bearing: number; turns: number; leaves: number; arrives: number } {
  const end = to.at as Spot
  const [de, dn] = [end[0] - start[0], end[1] - start[1]]
  const length = Math.hypot(de, dn)
  const bearing = length < 0.3 ? (from.facing ?? 0) : (Math.atan2(de, dn) * 180) / Math.PI
  const [out, back] = [Math.abs(signedTurn(from.facing ?? bearing, bearing)) / TURN_RATE, Math.abs(signedTurn(bearing, to.facing ?? bearing)) / TURN_RATE]
  const walk = length < 0.3 ? 0 : length / PACE
  const squeeze = Math.min(1, (to.get - from.get) / Math.max(1e-6, out + walk + back))
  const arrives = to.get - back * squeeze
  const leaves = arrives - walk * squeeze
  return { bearing, turns: leaves - out * squeeze, leaves, arrives }
}

function turning([east, north]: Spot, { from, to, f }: { from: number; to: number; f: number }, carrying: boolean): CrewState {
  const turn = signedTurn(from, to)
  const s = Math.min(1, Math.max(0, f))
  const eased = s * s * (3 - 2 * s)
  // A step a TURN_STEP (half a stride of the lope's, STRIDE in evaMotion.ts), short.
  const stepped = ((Math.abs(turn) * eased) / TURN_STEP) * 0.75
  const amount = Math.abs(turn) < 2 ? 0 : 0.3 * Math.min(1, s / 0.2, (1 - s) / 0.2)
  return { pose: carrying ? 'carry' : 'walk', east, north, facing: from + turn * eased, gait: { travelled: stepped, amount } }
}

// The last key at or before `get` (-1: none yet).
function keyBefore(keys: readonly Key[], get: number): number {
  let i = keys.length - 1
  while (i >= 0 && keys[i].get > get) i--
  return i
}

function still(from: Key, to: Key, f: number): CrewState {
  const pose = from.pose ?? 'stand'
  if (from.at === 'pad') return { pose, pad: true }
  if (!isSpot(from.at)) return { pose: 'climb', ladder: isSpot(to.at) || to.at === 'pad' ? from.at.ladder : between(from.at.ladder, to.at.ladder, f) }
  return { pose, east: from.at[0], north: from.at[1], facing: from.facing ?? 0 }
}

// Under way between two spots (carrying where he set out carrying), facing his way.
const SETTING_OFF = 0.7
function walking(from: Key, to: Key, a: Spot, f: number): CrewState {
  const b = to.at as Spot
  const [de, dn] = [b[0] - a[0], b[1] - a[1]]
  const length = Math.hypot(de, dn)
  const way = (Math.atan2(de, dn) * 180) / Math.PI
  const travelled = f * length
  const amount = Math.min(1, travelled / SETTING_OFF, (length - travelled) / SETTING_OFF)
  const facing = way
  const stepped = steppedOver(travelled, length)
  return { pose: from.pose === 'carry' ? 'carry' : 'walk', east: between(a[0], b[0], f), north: between(a[1], b[1], f), facing, gait: { travelled: stepped, amount, hop: to.gait === 'hop' } }
}

// Setting off and stopping the steps are shorter (in proportion to the stride's `amount`), so
// quicker, the feet kept where they are: the ground gone over counted in full strides' worth (each
// metre at amount a as 1/a, a no less than SHORTEST).
const SHORTEST = 0.35
function steppedOver(travelled: number, length: number): number {
  const ramp = (x: number) => {
    if (x < SHORTEST * SETTING_OFF) return x / SHORTEST
    if (x < SETTING_OFF) return SETTING_OFF * (1 + Math.log(x / (SHORTEST * SETTING_OFF)))
    return SETTING_OFF * (1 + Math.log(1 / SHORTEST)) + x - SETTING_OFF
  }
  const middle = length / 2
  return travelled <= middle ? ramp(travelled) : 2 * ramp(middle) - ramp(length - travelled)
}

// Whether a thing is out (carried or standing).
export function itemShown(item: EvaItem, get: number): boolean {
  return itemState(item, get) !== null
}

export interface Footprint {
  get: number
  east: number
  north: number
  facing: number
}

// A boot's print every stride along each way walked, left and right a little apart, made when he
// passes there; and the first one, Armstrong's, beside the footpad.
const STRIDE = 0.75
const FEET_APART = 0.13
export function footprints(): Footprint[] {
  const prints = CREW.flatMap((crew) => CREW_KEYS[crew].slice(0, -1).flatMap((key, i) => printsAlong(key, CREW_KEYS[crew][i + 1])))
  return prints.sort((a, b) => a.get - b.get)
}

function printsAlong(from: Key, to: Key): Footprint[] {
  const start = from.at === 'pad' ? PAD : from.at
  if (!isSpot(start) || !isSpot(to.at)) return []
  const [de, dn] = [to.at[0] - start[0], to.at[1] - start[1]]
  const length = Math.hypot(de, dn)
  if (length < 0.3) return []
  const facing = (Math.atan2(de, dn) * 180) / Math.PI
  const [se, sn] = [dn / length, -de / length]
  const { leaves, arrives } = wayOf(from, to, start)
  return Array.from({ length: Math.ceil(length / STRIDE) }, (_, step) => {
    const f = Math.min(1, ((step + 1) * STRIDE) / length)
    const side = step % 2 === 0 ? 1 : -1
    return { get: between(leaves, arrives, f), east: start[0] + de * f + se * side * FEET_APART, north: start[1] + dn * f + sn * side * FEET_APART, facing }
  })
}
