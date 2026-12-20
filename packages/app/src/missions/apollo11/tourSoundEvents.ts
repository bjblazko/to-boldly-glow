import { RING_JETTISON, S_IC_SEPARATION, S_II_SEPARATION, TOWER_JETTISON } from './launchCast'

// The Apollo 11 tour's sound at its moments: the knocks felt on board (pyrotechnics firing, the
// docking latches catching) and the radio from the time, each at its mission time. Pure.

const T = (hours: number, minutes: number, seconds = 0) => hours * 3600 + minutes * 60 + seconds

// A bang: pyrotechnics cutting a joint or bolts; a clunk: the docking probe and latches; a motor:
// the escape tower's jettison motor.
export type KnockKind = 'bang' | 'clunk' | 'motor'

export interface Knock {
  get: number
  kind: KnockKind
  // How hard (0 to 1).
  size: number
}

export const KNOCKS: readonly Knock[] = [
  { get: S_IC_SEPARATION, kind: 'bang', size: 1 },
  { get: RING_JETTISON, kind: 'bang', size: 0.6 },
  { get: TOWER_JETTISON, kind: 'motor', size: 0.8 },
  { get: S_II_SEPARATION, kind: 'bang', size: 0.9 },
  // Columbia off the third stage, the adapter's panels blown open.
  { get: T(3, 15, 23), kind: 'bang', size: 0.9 },
  // Columbia's probe in Eagle's drogue, the twelve latches.
  { get: T(3, 24, 3.7), kind: 'clunk', size: 1 },
  // Eagle pulled out of the third stage: the springs let go.
  { get: T(4, 17, 3), kind: 'bang', size: 0.5 },
  { get: T(100, 12), kind: 'clunk', size: 0.6 },
  // The ascent stage cut from the descent stage: bolts, nuts, the umbilical's guillotine.
  { get: T(124, 22, 0.79), kind: 'bang', size: 1 },
  { get: T(128, 3), kind: 'clunk', size: 1 },
  // The ascent stage cast off with the docking ring: a charge round it.
  { get: T(130, 9, 31.2), kind: 'bang', size: 0.8 },
  // The command module off the service module.
  { get: T(194, 49, 12.7), kind: 'bang', size: 1 },
]

// The knocks between two mission times (after `from`, up to `to`).
export const knocksBetween = (from: number, to: number) => KNOCKS.filter((knock) => knock.get > from && knock.get <= to)

// A stretch of NASA's recordings laid on the mission's clock (packages/data-pipeline
// src/apollo/tourSounds.ts cuts them to these times): `file` under public/audio/apollo11/.
export interface RadioClip {
  file: string
  get: number
  seconds: number
}

export const RADIO: readonly RadioClip[] = [
  // The air-to-ground from the climb (tape 155-AAA, as NASA played it back): the roll program and
  // the first minute, the first staging, the ring and the tower, the second staging, the cutoff.
  { file: 'sound/radioLaunch', get: 5, seconds: 85 },
  { file: 'sound/radioStaging', get: 150, seconds: 55 },
  { file: 'sound/radioStaging2', get: 540, seconds: 22 },
  { file: 'sound/radioOrbit', get: 688, seconds: 24 },
  // The burn out of Earth orbit: "ignition", "we confirm ignition and the thrust is go".
  { file: 'sound/radioTli', get: T(2, 44), seconds: 38 },
  // The landing (tape 550-AAG, the flight director's loop with the air-to-ground): the 1202 program
  // alarm, "we're go on that alarm"...
  { file: 'sound/radioAlarm', get: T(102, 38, 15), seconds: 60 },
  // ...and the last minutes down: "60 seconds", "contact light", "the Eagle has landed".
  { file: 'sound/radioLanding', get: T(102, 43, 45), seconds: 152 },
  // Armstrong at the first step (NASA's Historical Sounds; the pause before it shortened there).
  { file: 'surface', get: T(109, 24, 12), seconds: 13 },
  // The moonwalk's air-to-ground (tape 175-AAA): the ground fine and powdery, moving around easy...
  { file: 'sound/radioSurface', get: T(109, 24, 43), seconds: 84 },
  // ...Aldrin off the ladder, "magnificent desolation"; the plaque read out...
  { file: 'sound/radioDesolation', get: T(109, 42, 42), seconds: 51 },
  { file: 'sound/radioPlaque', get: T(109, 52, 42), seconds: 42 },
  // ...how to move, the President's call, the seismometer levelled by eye.
  { file: 'sound/radioMobility', get: T(110, 13, 7), seconds: 76 },
  { file: 'sound/radioPresident', get: T(110, 16, 7), seconds: 140 },
  { file: 'sound/radioLevel', get: T(111, 4, 22), seconds: 61 },
  // Eagle's own recorder at the liftoff from the Moon: Aldrin's count, "proceed", "beautiful".
  { file: 'sound/radioMoonLiftoff', get: T(124, 21, 50), seconds: 60 },
  // The command module off the service module: Apollo Control awaiting the separation's confirmation.
  { file: 'sound/radioEntry', get: T(194, 49), seconds: 30 },
]

// The clip on the air at a mission time, and how far into it.
export function radioAt(get: number): { clip: RadioClip; offset: number } | null {
  const clip = RADIO.find((c) => get >= c.get && get < c.get + c.seconds)
  return clip ? { clip, offset: get - clip.get } : null
}
