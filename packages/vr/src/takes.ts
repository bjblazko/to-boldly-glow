import { mat4 } from 'gl-matrix'
import { RADIO } from '../../app/src/missions/apollo11/tourSoundEvents'
import { COUNTDOWN_GET } from '../../app/src/missions/apollo11/radioSubtitles'

// What the headset shows at the Apollo tour's stations, as stretches of the mission's own time (GET, s):
// the first runs quietly under the narrator and ends when he has told; those after it run in real time
// with the radio of those very seconds.

export const T = (hours: number, minutes: number, seconds = 0) => hours * 3600 + minutes * 60 + seconds

export interface Take {
  from: number
  to: number
  // Mission seconds a second (1: real time, with the radio).
  rate?: number
  // A part of another take: the second that one begins, for its animation.
  within?: number
  // Seen from inside the craft, in flight.
  inside?: boolean
  // The film's camera: seen from this place of the world, and how far it glides meanwhile (m).
  place?: number
  glide?: [east: number, up: number, south: number]
  // Something happens right at its beginning: it runs from there, however short the narrator is.
  opens?: boolean
}

const part = (whole: Take, from: number, to: number, rate?: number): Take => ({ from, to, within: whole.from, ...(rate && { rate }), ...(whole.inside && { inside: true }) })
const shot = (take: Take, glide: Take['glide'], place?: number): Take => ({ ...take, glide, ...(place !== undefined && { place }) })

// An animation of it is named after the second it begins.
export const clipName = (take: Take) => `t${Math.round(take.from)}`
// What is not there in a take: far off.
export const AWAY = mat4.fromTranslation(mat4.create(), [0, -50_000, 0])

// She lifts off while the narrator tells of it, and he ends when she is a spark over her column of
// smoke: nobody is to wait before a rocket that stands, or stare into an empty sky.
export const LAUNCH: Take[] = [
  { from: -60, to: 30 },
]
// In space: the stagings on the climb; the coast round Earth; the burn for the Moon; Columbia turning
// round to pull Eagle out; the burn behind the Moon; Eagle's legs out and off; the docking, Eagle cast
// off; the command module alone, down into the air.
export const FLIGHT = {
  ascent: [
    { from: 90, to: 150 },
    { from: 150, to: 205 },
    { from: 540, to: 562 },
    { from: 688, to: 709 },
  ],
  earthOrbit: [{ from: T(1, 0), to: T(1, 2) }],
  tli: [
    { from: T(2, 42), to: T(2, 44) },
    { from: T(2, 44), to: T(2, 45) },
  ],
  docking: [
    { from: T(3, 14, 20), to: T(3, 16, 20) },
    { from: T(3, 16, 20), to: T(3, 24, 20), rate: 8 },
    { from: T(4, 16, 50), to: T(4, 18, 10), rate: 2 },
  ],
  loi: [
    { from: T(75, 47, 40), to: T(75, 49, 40) },
    { from: T(75, 49, 40), to: T(75, 50, 25) },
  ],
  undocking: [
    { from: T(99, 54, 30), to: T(100, 11, 50), rate: 13 },
    { from: T(100, 11, 50), to: T(100, 13), rate: 2 },
    { from: T(100, 13), to: T(100, 20, 10), rate: 8 },
  ],
  rendezvous: [
    { from: T(127, 53), to: T(128, 2, 30), rate: 9 },
    { from: T(128, 2, 30), to: T(128, 3, 10) },
    { from: T(130, 9, 27), to: T(130, 10, 20), rate: 1.5 },
  ],
  entry: [
    { from: T(194, 47), to: T(194, 49) },
    { from: T(194, 49), to: T(194, 49, 45) },
    { from: T(194, 49, 45), to: T(194, 52, 10), rate: 4 },
    { from: T(195, 2, 40), to: T(195, 3, 5) },
  ],
} satisfies Record<string, Take[]>

// In Eagle's cockpit while she brakes, windows down, the Moon going by before them; turned over, the
// computer's first alarm, 1202; still on board, the ground coming up before the Commander's window; and
// her last half minute from the ground, when she is near enough to be found at once.
export const TOUCHDOWN: Take = { from: T(102, 43, 45), to: T(102, 46, 17) }
const ALARM: Take = { from: T(102, 38, 12), to: T(102, 39, 14), inside: true }
const OUTSIDE_FROM = T(102, 45, 14)
const APPROACH: Take = { ...part(TOUCHDOWN, TOUCHDOWN.from, OUTSIDE_FROM), inside: true }
const SETDOWN = part(TOUCHDOWN, OUTSIDE_FROM, TOUCHDOWN.to)
export const DOWN = [APPROACH, SETDOWN]
export const LANDING: Take[] = [{ from: T(102, 35, 45), to: T(102, 36, 55), inside: true }, ALARM, ...DOWN]
// Aldrin's count and the first seconds from the ground, then from the cockpit, the Moon falling away
// before the windows.
export const RISING: Take = { from: T(124, 21, 50), to: T(124, 22, 50) }
const UP = T(124, 22, 11)
export const LIFTOFF: Take[] = [{ from: T(124, 20), to: RISING.from }, { ...RISING, to: UP }, { from: UP, to: RISING.to, within: RISING.from, inside: true }]

// Armstrong's and Aldrin's: the two are out.
export const MOONWALK = {
  // Down the ladder; the step, the dust, his first minutes.
  firstStep: [
    { from: T(109, 20), to: T(109, 21, 40) },
    { from: T(109, 24, 10), to: T(109, 26, 10) },
  ],
  // Aldrin down the ladder, "magnificent desolation"; the plaque; the TV camera carried out.
  moonwalk: [
    { from: T(109, 41), to: T(109, 42, 40) },
    { from: T(109, 42, 40), to: T(109, 44, 20) },
    { from: T(109, 52, 40), to: T(109, 53, 26) },
    { from: T(109, 59, 5), to: T(109, 59, 50) },
  ],
  // The flag carried over and pushed in; the salute; how to move; the President's call.
  flag: [
    { from: T(110, 8, 25), to: T(110, 10, 30) },
    { from: T(110, 10, 30), to: T(110, 11, 20) },
    { from: T(110, 13, 5), to: T(110, 14, 24) },
    { from: T(110, 16, 5), to: T(110, 18, 28) },
  ],
  // The seismometer and the laser reflector set down, unfolded, levelled.
  experiments: [
    { from: T(110, 54, 40), to: T(110, 56, 20) },
    { from: T(110, 58, 40), to: T(110, 59, 22) },
    { from: T(111, 4, 18), to: T(111, 5, 24) },
  ],
} satisfies Record<string, Take[]>

// The narrated tour: what still runs once he has told is cut short, or runs faster.
export const TOUR: Record<string, Take[]> = {
  ...FLIGHT,
  ...MOONWALK,
  launch: LAUNCH,
  ascent: [FLIGHT.ascent[0], part(FLIGHT.ascent[1], 155, 190), part(FLIGHT.ascent[2], 543, 560), part(FLIGHT.ascent[3], 690, 709)],
  // Columbia comes off and the adapter's panels fly apart ten seconds after one has come.
  docking: [{ ...part(FLIGHT.docking[0], T(3, 15, 13), T(3, 15, 52)), opens: true }, part(FLIGHT.docking[0], T(3, 15, 52), T(3, 16, 20), 3), part(FLIGHT.docking[1], T(3, 16, 20), T(3, 24, 20), 16), part(FLIGHT.docking[2], T(4, 16, 50), T(4, 17, 40), 2)],
  undocking: [FLIGHT.undocking[0], part(FLIGHT.undocking[1], T(100, 11, 50), T(100, 12, 40), 2), part(FLIGHT.undocking[2], T(100, 13), T(100, 20, 10), 14)],
  landing: [LANDING[0], part(ALARM, T(102, 38, 12), T(102, 38, 52)), ...DOWN],
  firstStep: [MOONWALK.firstStep[0], part(MOONWALK.firstStep[1], T(109, 24, 10), T(109, 25, 35))],
  moonwalk: [MOONWALK.moonwalk[0], part(MOONWALK.moonwalk[1], T(109, 42, 40), T(109, 43, 45)), MOONWALK.moonwalk[2], part(MOONWALK.moonwalk[3], T(109, 59, 5), T(109, 59, 35))],
  flag: [MOONWALK.flag[0], MOONWALK.flag[1], part(MOONWALK.flag[2], T(110, 13, 5), T(110, 13, 53)), part(MOONWALK.flag[3], T(110, 16, 50), T(110, 17, 52))],
  experiments: [MOONWALK.experiments[0], part(MOONWALK.experiments[1], T(110, 58, 40), T(110, 59, 10)), part(MOONWALK.experiments[2], T(111, 4, 40), T(111, 5, 20))],
  entry: [FLIGHT.entry[0], FLIGHT.entry[1], part(FLIGHT.entry[2], T(194, 49, 45), T(194, 52, 10), 8), FLIGHT.entry[3]],
}

// The film (the web app's apollo11FilmStations.ts): the picture and the sound of the time only, all of it
// in real time, some 20 minutes. Its shots are parts of the takes above.
export const FILM: Record<string, Take[]> = {
  // Up the tower; before the hatch; at the engines as they light; beside the tower as she climbs past;
  // from the meadow.
  launch: [
    shot({ from: -25, to: -17 }, [-9, 13, -7], 8),
    shot({ from: -17, to: -9 }, [2, -5, 2], 6),
    shot({ from: -9, to: 3.5 }, [0, 0, 1.5], 1),
    shot({ from: 3.5, to: 13 }, [5, 5, 3], 5),
    shot({ from: 13, to: 30 }, [8, 0, -10], 3),
  ],
  ascent: [part(FLIGHT.ascent[0], 90, 108), shot(part(FLIGHT.ascent[1], 155, 203), [0, 4, -14], 7), shot(part(FLIGHT.ascent[2], 543, 560), [-4, 3, -4], 8), shot(part(FLIGHT.ascent[3], 690, 709), [-4, 0, -4], 5)],
  earthOrbit: [part(FLIGHT.earthOrbit[0], T(1, 0), T(1, 0, 25))],
  tli: [part(FLIGHT.tli[1], T(2, 44), T(2, 44, 50))],
  docking: [part(FLIGHT.docking[0], T(3, 15), T(3, 15, 35)), shot(part(FLIGHT.docking[1], T(3, 23, 50), T(3, 24, 20)), [-2, 1, 0], 4), part(FLIGHT.docking[2], T(4, 16, 55), T(4, 17, 20))],
  loi: [FLIGHT.loi[1]],
  undocking: [part(FLIGHT.undocking[1], T(100, 11, 50), T(100, 12, 30))],
  landing: [ALARM, APPROACH, shot(SETDOWN, [-0.8, 0, 2.6])],
  firstStep: [shot(part(MOONWALK.firstStep[1], T(109, 24, 10), T(109, 25, 35)), [-1, 0, -1.1])],
  moonwalk: [shot(part(MOONWALK.moonwalk[1], T(109, 42, 40), T(109, 43, 45)), [-1, 0, -1.1])],
  flag: [part(MOONWALK.flag[0], T(110, 10), T(110, 10, 30)), part(MOONWALK.flag[1], T(110, 10, 30), T(110, 11, 5)), shot(part(MOONWALK.flag[3], T(110, 16, 50), T(110, 17, 39)), [1.9, 0, -1.7])],
  experiments: [shot(part(MOONWALK.experiments[2], T(111, 4, 40), T(111, 5, 20)), [1.9, 0, 0.6])],
  liftoff: [part(LIFTOFF[0], T(124, 21, 30), T(124, 21, 50)), ...LIFTOFF.slice(1)],
  rendezvous: [FLIGHT.rendezvous[1], part(FLIGHT.rendezvous[2], T(130, 9, 27), T(130, 9, 55))],
  entry: [part(FLIGHT.entry[1], T(194, 49), T(194, 49, 40)), FLIGHT.entry[3]],
}

// The recordings of the stretches shown, by the name the app has them under.
const SHOWN: Take[] = [LAUNCH, LANDING, LIFTOFF, ...Object.values(FLIGHT), ...Object.values(MOONWALK), ...Object.values(TOUR), ...Object.values(FILM)].flat()
const COUNTDOWN = { file: 'launch', get: COUNTDOWN_GET, seconds: 17.7 }
export const RADIO_HEARD = [COUNTDOWN, ...RADIO].filter(({ get }) => SHOWN.some(({ from, to, rate = 1 }) => rate === 1 && get >= from && get < to)).map((clip) => ({ ...clip, name: clip.file.replace('sound/', '') }))
