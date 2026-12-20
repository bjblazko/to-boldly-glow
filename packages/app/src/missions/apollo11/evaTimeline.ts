// Apollo 11's moonwalk in mission time (GET): where Armstrong and Aldrin are and how they stand,
// what they have set up, where they have trodden (spec 2026-11-29-tranquility-base-eva-design.md).
// Places in metres east and north of Eagle's middle on the ground; Eagle's ladder faces west.
// Times from the Apollo Lunar Surface Journal (facts only) and the Mission Report. Places the
// sources give in metres: the laser reflector (LRRR) about 18 m south of the southern footpad, the
// seismometer (PSEP) about 24 m (Pustynski's map, cited by the ALSJ), the TV camera some 12 to
// 18 m to the northwest. The flag, the solar wind collector and every way walked are APPROX.

const T = (hours: number, minutes: number, seconds = 0) => hours * 3600 + minutes * 60 + seconds

export type Crew = 'armstrong' | 'aldrin'
export const CREW: readonly Crew[] = ['armstrong', 'aldrin']
export type CrewPose = 'stand' | 'walk' | 'climb' | 'carry' | 'salute'
export type EvaItem = 'flag' | 'tv' | 'swc' | 'psep' | 'lrrr'

type Spot = readonly [east: number, north: number]
// On the ladder (the height of the feet over the footpad's sole, m) or on the footpad.
type Place = Spot | { ladder: number } | 'pad'

interface Key {
  get: number
  at: Place
  pose?: CrewPose
  // Which way he faces (degrees from north toward east) where he stands still.
  facing?: number
}

// Where a crew member is at a moment; under way, how far he has gone on this way (m) and how much
// of his stride he has (0 standing, 1 in full stride: setting off and stopping in between).
export interface Gait {
  travelled: number
  amount: number
}
export type CrewState = { pose: CrewPose; gait?: Gait } & ({ ladder: number } | { pad: true } | { east: number; north: number; facing: number })

// Eagle's footpad under the ladder, and the ladder's rungs (feet height over the sole): the porch's
// top rung to the lowest, from which Armstrong let himself down onto the pad.
export const PAD: Spot = [-4.45, 0]
const PORCH = 3.15
const LOW_RUNG = 0.95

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

// From when (to when) each thing stands on the ground.
export const ITEM_TIMES: Record<EvaItem, { from: number; to: number }> = {
  tv: { from: T(109, 59, 40), to: Infinity },
  swc: { from: T(110, 3, 50), to: T(111, 26, 24) },
  flag: { from: T(110, 10, 40), to: Infinity },
  psep: { from: T(110, 55, 42), to: Infinity },
  lrrr: { from: T(110, 59, 15), to: Infinity },
}

const FLAG_SIDE = { armstrong: [-9.4, 2.4] as Spot, aldrin: [-7.6, 2.0] as Spot }
// Toward the TV camera from the flag (the President's call, both in its picture).
const TO_CAMERA = 345

const ARMSTRONG: Key[] = [
  { get: T(109, 19, 16), at: { ladder: PORCH }, pose: 'climb' },
  { get: T(109, 21, 0), at: { ladder: LOW_RUNG }, pose: 'climb' },
  { get: T(109, 21, 30), at: 'pad' },
  { get: T(109, 24, 15), at: 'pad' },
  { get: T(109, 24, 20), at: [-5.3, 0.2], facing: 270 },
  { get: T(109, 33, 0), at: [-6.5, -0.8], facing: 250 },
  { get: T(109, 40, 0), at: [-6.2, 2.0], facing: 110 },
  { get: T(109, 58, 0), at: [-6.2, 2.0], pose: 'carry' },
  { get: T(109, 59, 40), at: [-11, 11.3], facing: 150 },
  { get: T(110, 1, 30), at: [-8, 5], facing: 200 },
  { get: T(110, 9, 0), at: FLAG_SIDE.armstrong, pose: 'carry', facing: 90 },
  { get: T(110, 11, 0), at: FLAG_SIDE.armstrong, facing: 90 },
  { get: T(110, 16, 20), at: FLAG_SIDE.armstrong, facing: TO_CAMERA },
  { get: T(110, 18, 30), at: FLAG_SIDE.armstrong, facing: TO_CAMERA },
  { get: T(110, 25, 0), at: [-6, -6], facing: 60 },
  { get: T(110, 32, 0), at: [4, -7], facing: 330 },
  { get: T(110, 40, 0), at: [7, 2], facing: 270 },
  { get: T(110, 48, 0), at: [2.5, -3.0], facing: 220 },
  { get: T(110, 55, 30), at: [2.5, -3.0], pose: 'carry' },
  { get: T(110, 59, 3), at: [-2.6, -20.2], facing: 270 },
  { get: T(111, 5, 0), at: [-5, -15], facing: 180 },
  { get: T(111, 34, 0), at: [-5, -15] },
  { get: T(111, 37, 0), at: [-5.3, 0], facing: 90 },
  { get: T(111, 38, 8), at: { ladder: LOW_RUNG }, pose: 'climb' },
  { get: T(111, 38, 58), at: { ladder: PORCH }, pose: 'climb' },
]

const ALDRIN: Key[] = [
  { get: T(109, 39, 57), at: { ladder: PORCH }, pose: 'climb' },
  { get: T(109, 42, 40), at: { ladder: LOW_RUNG }, pose: 'climb' },
  { get: T(109, 43, 10), at: 'pad' },
  { get: T(109, 43, 47), at: 'pad' },
  { get: T(109, 43, 52), at: [-5.4, -0.9], facing: 270 },
  { get: T(109, 50, 0), at: [-7, -2.5], facing: 30 },
  { get: T(110, 2, 30), at: [-3.6, 4.4], facing: 90 },
  { get: T(110, 4, 0), at: [-4.5, 3.2], facing: 250 },
  { get: T(110, 9, 30), at: FLAG_SIDE.aldrin, facing: 270 },
  { get: T(110, 10, 50), at: FLAG_SIDE.aldrin, pose: 'salute', facing: 290 },
  { get: T(110, 11, 10), at: FLAG_SIDE.aldrin, facing: 290 },
  { get: T(110, 16, 20), at: FLAG_SIDE.aldrin, facing: TO_CAMERA },
  { get: T(110, 18, 30), at: FLAG_SIDE.aldrin, facing: TO_CAMERA },
  { get: T(110, 30, 0), at: [3, 4], facing: 230 },
  { get: T(110, 52, 30), at: [3.2, -2.0], facing: 120 },
  { get: T(110, 54, 0), at: [3.2, -2.0], pose: 'carry' },
  { get: T(110, 55, 30), at: [-6.3, -25], facing: 180 },
  { get: T(111, 6, 0), at: [-4, -12], facing: 0 },
  { get: T(111, 20, 11), at: [-3.6, 4.4], facing: 90 },
  { get: T(111, 26, 24), at: [-5.3, 0.4], facing: 90 },
  { get: T(111, 27, 23), at: { ladder: LOW_RUNG }, pose: 'climb' },
  { get: T(111, 28, 30), at: { ladder: PORCH }, pose: 'climb' },
]

export const CREW_KEYS: Record<Crew, readonly Key[]> = { armstrong: ARMSTRONG, aldrin: ALDRIN }

const isSpot = (place: Place): place is Spot => Array.isArray(place)

// They walked at about a metre a second (a lope); with longer between two spots, he stays at the
// first until he has to set off.
const PACE = 1
function departure(from: number, to: number, distance: number): number {
  return Math.max(from, to - distance / PACE)
}
const between = (a: number, b: number, f: number) => a + (b - a) * f

// Where he is at `get`, or null while he is inside Eagle.
export function crewAt(crew: Crew, get: number): CrewState | null {
  const keys = CREW_KEYS[crew]
  const i = keyBefore(keys, get)
  if (i < 0 || i === keys.length - 1) return null
  const [from, to] = [keys[i], keys[i + 1]]
  // Off the footpad onto the ground: the first step.
  const start = from.at === 'pad' && isSpot(to.at) ? PAD : from.at
  if (!isSpot(start) || !isSpot(to.at)) return still(from, to, (get - from.get) / Math.max(1e-6, to.get - from.get))
  const leaves = departure(from.get, to.get, Math.hypot(to.at[0] - start[0], to.at[1] - start[1]))
  return walking(from, to, start, Math.max(0, (get - leaves) / Math.max(1e-6, to.get - leaves)))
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

// Under way between two spots (carrying where he set out carrying), facing his way - turning to it
// over his first steps and to where he will stand over his last; standing still where the two are
// the same.
const SETTING_OFF = 0.7
function walking(from: Key, to: Key, a: Spot, f: number): CrewState {
  const b = to.at as Spot
  const [de, dn] = [b[0] - a[0], b[1] - a[1]]
  const length = Math.hypot(de, dn)
  if (length < 0.3 || f <= 0) return { pose: from.pose ?? 'stand', east: a[0], north: a[1], facing: from.facing ?? 0 }
  const way = (Math.atan2(de, dn) * 180) / Math.PI
  const travelled = f * length
  const amount = Math.min(1, travelled / SETTING_OFF, (length - travelled) / SETTING_OFF)
  const facing = wayFacing(from, to, way, { travelled, length })
  return { pose: from.pose === 'carry' ? 'carry' : 'walk', east: between(a[0], b[0], f), north: between(a[1], b[1], f), facing, gait: { travelled, amount } }
}

// Facing his way, turned from how he stood over the first steps and to how he will stand over the last.
function wayFacing(from: Key, to: Key, way: number, { travelled, length }: { travelled: number; length: number }): number {
  if (travelled < length / 2) return turnedTo(from.facing ?? way, way, travelled / SETTING_OFF)
  return turnedTo(to.facing ?? way, way, (length - travelled) / SETTING_OFF)
}

// From one bearing to another the short way round, `f` of the way (degrees).
function turnedTo(from: number, to: number, f: number): number {
  const turn = ((((to - from) % 360) + 540) % 360) - 180
  const s = Math.min(1, Math.max(0, f))
  return from + turn * s * s * (3 - 2 * s)
}

export function itemShown(item: EvaItem, get: number): boolean {
  const { from, to } = ITEM_TIMES[item]
  return get >= from && get < to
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
  const leaves = departure(from.get, to.get, length)
  return Array.from({ length: Math.ceil(length / STRIDE) }, (_, step) => {
    const f = Math.min(1, ((step + 1) * STRIDE) / length)
    const side = step % 2 === 0 ? 1 : -1
    return { get: between(leaves, to.get, f), east: start[0] + de * f + se * side * FEET_APART, north: start[1] + dn * f + sn * side * FEET_APART, facing }
  })
}
