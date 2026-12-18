import { BURNS, type Engine } from './engineBurns'

// What the Apollo 11 tour sounds like at a moment, as levels for the sound's layers (tourSound.ts
// plays them). Pure.
//   marsh  the marsh round the pad before the launch: insects and birds - falling silent as the
//          engines' roar reaches them.
//   roar   the engines heard through the air from outside (NASA's recording of a Saturn V): late by
//          the time sound takes from them to the camera, quieter and duller the farther they are,
//          gone as the air thins on the climb.
//   hull   the engines heard through the structure, from on board: a low rumble.
// While the tour runs fast (mission time sped up) everything steps back; in slow motion the roar
// is played slower and deeper.

export interface SoundMoment {
  stationId: string
  get: number
  // Mission seconds a tour second (1 at real time, under 1 in slow motion).
  rate: number
  // From the camera to the nearest burning engine's nozzle (m), if one burns in the picture's scene.
  engineM: number | null
  // The craft's height over the ground on the climb (km), if climbing.
  heightKm: number | null
}

export interface SoundLevels {
  marsh: number
  roar: number
  // The roar's low-pass (Hz): duller far off.
  roarCutoff: number
  // The roar's playback speed (slow motion).
  roarSpeed: number
  hull: number
}

const SOUND_M_PER_S = 343
// Thrust felt as loudness, each engine set at full (the F-1s' together the loudest).
const LOUDNESS: Partial<Record<Engine, number>> = { f1: 1, j2Five: 0.5, j2: 0.35 }
// The F-1s came up to full thrust over some seconds; a cutoff is near instant.
const RAMP_SECONDS = 4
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

const smooth = (x: number) => x * x * (3 - 2 * x)
const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x))

// How loud the climb's engines burn at a mission time (0 to 1).
export function enginesAt(get: number): number {
  let level = 0
  for (const burn of BURNS) {
    const loudness = LOUDNESS[burn.engine]
    if (!loudness || get < burn.from || get > burn.to + CUTOFF_SECONDS) continue
    const rising = smooth(clamp((get - burn.from) / RAMP_SECONDS))
    const falling = 1 - clamp((get - burn.to) / CUTOFF_SECONDS)
    level = Math.max(level, loudness * rising * falling)
  }
  return level
}

// How much of the climb is still in air (1 on the ground, toward 0 in space).
const airAt = (heightKm: number | null) => (heightKm === null ? 1 : Math.exp(-Math.max(0, heightKm) / AIR_KM))

function roarOf(m: SoundMoment, onBoard: boolean): { level: number; cutoff: number } {
  if (m.engineM === null) return { level: 0, cutoff: 20000 }
  // Heard as it was when the sound left the engines.
  const heard = enginesAt(m.get - (onBoard ? 0 : m.engineM / SOUND_M_PER_S))
  const near = Math.min(1, NEAR_M / Math.max(m.engineM, 1))
  const level = heard * Math.pow(near, 0.8) * airAt(m.heightKm) * (onBoard ? 0.55 : 1)
  const cutoff = 300 + 15000 * Math.pow(Math.min(1, BRIGHT_M / Math.max(m.engineM, 1)), 0.6) * airAt(m.heightKm)
  return { level, cutoff }
}

function marshOf(m: SoundMoment): number {
  if (m.stationId !== 'launch' || m.get < MARSH.from) return 0
  // The birds fall silent as the roar reaches the camera (late by its distance from the pad).
  const late = m.engineM === null ? 0 : m.engineM / SOUND_M_PER_S
  const heard = m.get - late
  return 1 - smooth(clamp((heard - MARSH.silentFrom) / (MARSH.silentBy - MARSH.silentFrom)))
}

export function soundLevels(m: SoundMoment): SoundLevels {
  const onBoard = m.engineM !== null && m.engineM < ON_BOARD_M && m.get > 1
  const roar = roarOf(m, onBoard)
  // Sped up, the scene's sounds step back (to a tenth at a hundred times real time).
  const pace = m.rate <= 1.5 ? 1 : clamp(Math.pow(1.5 / m.rate, 0.5), 0.1)
  const hull = onBoard ? enginesAt(m.get) * (0.35 + 0.65 * (1 - airAt(m.heightKm))) : 0
  return {
    marsh: marshOf(m) * (m.rate <= 1.5 ? 1 : 0),
    roar: roar.level * pace,
    roarCutoff: roar.cutoff,
    roarSpeed: m.rate < 1 ? clamp(0.35 + 0.65 * m.rate, 0.5, 1) : 1,
    hull: hull * pace,
  }
}
