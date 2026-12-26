import { BURNS, type Engine } from './engineBurns'

// What the Apollo 11 tour sounds like at a moment, as levels for the sound's layers (tourSound.ts
// plays them). Pure. In the air the tour is heard from outside, in space from on board:
//   marsh  the marsh round the pad before the launch: insects and birds - falling silent as the
//          engines' roar reaches them.
//   roar   the engines heard through the air from outside (NASA's recording of a Saturn V): late by
//          the time sound takes from them to the camera, quieter and duller the farther they are,
//          gone as the air thins on the climb.
//   hull   the engines heard through the structure, on board: a low rumble - the climb's stages,
//          and in space each engine's burn.
//   cabin  the cabin's fans and pumps in space: Columbia's a low hum, Eagle's louder and brighter.
//   rcs    the thrusters' pulses, felt through the hull.
// While the tour runs fast (mission time sped up) the moment's sounds step back; in slow motion the
// roar is played slower and deeper.

export type Craft = 'columbia' | 'eagle'

export interface SoundMoment {
  stationId: string
  get: number
  // Mission seconds a tour second (1 at real time, under 1 in slow motion).
  rate: number
  // From the camera to the nearest burning engine's nozzle (m), if one burns in the picture's scene.
  engineM: number | null
  // The craft's height over the ground on the climb (km), if climbing.
  heightKm: number | null
  // The craft the picture is about: whose cabin is heard.
  subject: Craft | null
  // The thrusters firing now.
  rcs: number
}

export interface SoundLevels {
  marsh: number
  roar: number
  // The roar's low-pass (Hz): duller far off.
  roarCutoff: number
  // The roar's playback speed (slow motion).
  roarSpeed: number
  hull: number
  cabin: number
  // The cabin's hum's brightness (its low-pass, Hz).
  cabinTone: number
  rcs: number
}

const SOUND_M_PER_S = 343
// Thrust heard as loudness from outside, each engine at full (the F-1s together the loudest).
const OUTSIDE: Partial<Record<Engine, number>> = { f1: 1, j2Five: 0.5, j2: 0.35 }
// ...and through the structure on board, whose craft it is: the stack's (Columbia on top) or Eagle's.
const ON_BOARD: Record<Engine, { level: number; craft: Craft }> = {
  f1: { level: 1, craft: 'columbia' },
  j2Five: { level: 0.75, craft: 'columbia' },
  j2: { level: 0.6, craft: 'columbia' },
  sps: { level: 0.65, craft: 'columbia' },
  descent: { level: 0.5, craft: 'eagle' },
  ascent: { level: 0.6, craft: 'eagle' },
}
// The F-1s came up to full thrust over some seconds, the others within one; a cutoff is near instant.
const rampOf = (engine: Engine) => (engine === 'f1' ? 4 : 0.8)
const CUTOFF_SECONDS = 0.3
// Nearer than this, a camera rides on the stack.
const ON_BOARD_M = 140
// The roar's full loudness up to this distance, its pitch full up to the second.
const NEAR_M = 250
const BRIGHT_M = 150
// The air's scale height (km).
const AIR_KM = 7
// The marsh, up to its birds' falling silent.
const MARSH = { from: -60, silentFrom: -7.5, silentBy: -4.5 }
// Heard from outside: the climb's stations; out on the Moon's surface, nothing but the radio.
const IN_AIR = new Set(['launch', 'ascent'])
const ON_THE_SURFACE = new Set(['firstStep', 'moonwalk'])
// Another craft's engine, heard from this one (Eagle's from Columbia, Columbia's from Eagle).
const ACROSS = 0.15
const CABIN_TONE: Record<Craft, number> = { columbia: 480, eagle: 1100 }

const smooth = (x: number) => x * x * (3 - 2 * x)
const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x))

// How loud the engines burn at a mission time (0 to 1), each weighed by `loudness`.
export function enginesAt(get: number, loudness: (engine: Engine) => number = (engine) => OUTSIDE[engine] ?? 0): number {
  let level = 0
  for (const burn of BURNS) {
    const weight = loudness(burn.engine)
    if (!weight || get < burn.from || get > burn.to + CUTOFF_SECONDS) continue
    const rising = smooth(clamp((get - burn.from) / rampOf(burn.engine)))
    const falling = 1 - clamp((get - burn.to) / CUTOFF_SECONDS)
    level = Math.max(level, weight * rising * falling)
  }
  return level
}

// The burns heard on board the craft `subject`.
const onBoardAt = (get: number, subject: Craft | null) => enginesAt(get, (engine) => ON_BOARD[engine].level * (ON_BOARD[engine].craft === (subject ?? 'columbia') ? 1 : ACROSS))

// How much of the climb is still in air (1 on the ground, toward 0 in space).
const airAt = (heightKm: number | null) => (heightKm === null ? 1 : Math.exp(-Math.max(0, heightKm) / AIR_KM))

function roarOf(m: SoundMoment, onBoard: boolean): { level: number; cutoff: number } {
  if (m.engineM === null || !IN_AIR.has(m.stationId)) return { level: 0, cutoff: 20000 }
  // Heard as it was when the sound left the engines.
  const heard = enginesAt(m.get - (onBoard ? 0 : m.engineM / SOUND_M_PER_S))
  const near = Math.min(1, NEAR_M / Math.max(m.engineM, 1))
  const level = heard * Math.pow(near, 0.8) * airAt(m.heightKm) * (onBoard ? 0.55 : 1)
  const cutoff = 300 + 15000 * Math.pow(Math.min(1, BRIGHT_M / Math.max(m.engineM, 1)), 0.6) * airAt(m.heightKm)
  return { level, cutoff }
}

function marshOf(m: SoundMoment): number {
  if (m.stationId !== 'launch' || m.get < MARSH.from || m.rate > 1.5) return 0
  // The birds fall silent as the roar reaches the camera (late by its distance from the pad).
  const late = m.engineM === null ? 0 : m.engineM / SOUND_M_PER_S
  const heard = m.get - late
  return 1 - smooth(clamp((heard - MARSH.silentFrom) / (MARSH.silentBy - MARSH.silentFrom)))
}

// The rumble through the structure: on the climb from the stack (more of it as the air thins), in
// space from every burn.
function hullOf(m: SoundMoment, onBoard: boolean): number {
  if (ON_THE_SURFACE.has(m.stationId)) return 0
  if (!IN_AIR.has(m.stationId)) return onBoardAt(m.get, m.subject)
  return onBoard ? enginesAt(m.get) * (0.35 + 0.65 * (1 - airAt(m.heightKm))) : 0
}

// The cabin heard in space; on the climb, once the air has thinned.
function cabinOf(m: SoundMoment): number {
  if (ON_THE_SURFACE.has(m.stationId) || m.stationId === 'launch') return 0
  return m.stationId === 'ascent' ? 0.6 * (1 - airAt(m.heightKm)) : 1
}

export function soundLevels(m: SoundMoment): SoundLevels {
  const onBoard = m.engineM !== null && m.engineM < ON_BOARD_M && m.get > 1
  const roar = roarOf(m, onBoard)
  // Sped up, the scene's sounds step back (to a tenth at a hundred times real time).
  const pace = m.rate <= 1.5 ? 1 : clamp(Math.pow(1.5 / m.rate, 0.5), 0.1)
  return {
    marsh: marshOf(m),
    roar: roar.level * pace,
    roarCutoff: roar.cutoff,
    roarSpeed: m.rate < 1 ? clamp(0.35 + 0.65 * m.rate, 0.5, 1) : 1,
    hull: hullOf(m, onBoard) * pace,
    cabin: cabinOf(m),
    cabinTone: CABIN_TONE[m.subject ?? 'columbia'],
    rcs: m.rcs > 0 && m.rate <= 30 ? Math.min(1, 0.5 + 0.1 * m.rcs) : 0,
  }
}
