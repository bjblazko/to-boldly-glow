import type { Vec3 } from '../../math/tuples'
import type { Crew } from './evaTimeline'
import type { ShotSpec } from './shots'
import type { PinnedShot, PlannedShot, StationShots } from './stationShots'

// The camera on the Moon's ground (stationShots.ts's stations on it): the first step, the moonwalk
// and the work after it, told beat by beat - each beat pinned to its stretch of the mission, mostly
// following one of the two as he goes (crewFollow.ts), some cameras moving with him. Eagle's ladder
// faces west, the Sun low in the east behind it: cameras on the Sun's side see the suits lit, the
// shadows long; looking east, into the light, they see the two against the black sky and Eagle.
// Places: m east and north of Eagle's middle, and over the ground.

const T = (hours: number, minutes: number, seconds = 0) => hours * 3600 + minutes * 60 + seconds
type Lens = ShotSpec['lens']
type Ground = Extract<ShotSpec, { kind: 'ground' }>

// A camera at [east, north, height], looking at a point, or following one of the two.
const at = (lens: Lens, [east, north, height]: number[], look?: Vec3): Ground => ({ kind: 'ground', lens, east, north, height, look })
// (`who`: whom, and the height over his feet looked at.)
const follow = (lens: Lens, [east, north, height]: number[], [crew, over]: [Crew, number], compose?: [number, number]): Ground => ({ kind: 'ground', lens, east, north, height, follow: { crew, height: over }, ...(compose ? { compose } : {}) })
// Moving on to `to` over the shot (a dolly).
const moving = (spec: Ground, to: Vec3): Ground => ({ ...spec, move: to })
const beat = (from: number, to: number, spec: ShotSpec): PinnedShot => ({ from, to, spec, seconds: 0 })
const takes = (...specs: ShotSpec[]): PlannedShot[] => specs.map((spec) => ({ spec, seconds: 7 }))

const LADDER_FOOT: Vec3 = [-4.8, 0, 1.2]
const PLAQUE: Vec3 = [-4.9, 0.2, 1.0]
const AT_FLAG: Vec3 = [-8.5, 2.6, 1.3]
const AT_SWC: Vec3 = [-3.6, 4.8, 0.9]
const AT_LRRR: Vec3 = [-3.5, -20.8, 0.8]
// The two by the flag, seen from low down: over their heads the black sky.
const LOOKING_UP_AT_FLAG: Vec3 = [-8.5, 2.8, 2.1]

// Armstrong's first step and his first minutes on the ground.
export const FIRST_STEP: StationShots = {
  focus: 'eagle',
  shots: takes(at('wide', [40, 25, 1.6])),
  pinned: [
    beat(T(109, 23), T(109, 23, 50), { ...at('tele', [260, -140, 12]), compose: [-0.3, 0.1] }),
    // Down the ladder, onto the footpad and off it (109:24:15).
    beat(T(109, 23, 50), T(109, 24, 30), at('normal', [-12, -7, 1.6], LADDER_FOOT)),
    beat(T(109, 24, 30), T(109, 24, 50), moving(follow('wide', [-8.5, -3.5, 1.1], ['armstrong', 1.2], [0.2, 0.05]), [-9, -1.5, 1])),
    // Kicking the dust with his toe: down at the boots.
    beat(T(109, 24, 50), T(109, 25, 6), follow('normal', [-6.9, 1.9, 0.2], ['armstrong', 0.1])),
    // Looking at the ground, from over Eagle's footpad.
    beat(T(109, 25, 6), T(109, 25, 40), follow('wide', [-3.4, -2.6, 1.5], ['armstrong', 1.3], [-0.2, 0])),
    // His first steps: "no difficulty in moving around".
    beat(T(109, 25, 40), T(109, 26, 15), moving(follow('normal', [-14, -7, 1.6], ['armstrong', 1], [0.25, 0.1]), [-14, -2.5, 1.6])),
  ],
}

// Aldrin's way down, looking round, the plaque, the TV camera carried out.
export const MOONWALK: StationShots = {
  focus: 'eagle',
  shots: takes(
    follow('wide', [-12, -4, 1.7], ['armstrong', 1.1], [-0.3, 0.1]),
    { ...at('tele', [140, 50, 4]), compose: [0.25, -0.05] },
    follow('normal', [-2, 9, 1.6], ['aldrin', 1.1], [0.25, 0.05]),
    { ...at('ultraWide', [4, -9, 1.2]), compose: [0.3, 0.15] },
    follow('tele', [-30, -12, 1.6], ['armstrong', 1], [0.2, 0]),
  ),
  pinned: [
    // Aldrin on the ladder (under the narrator), then from below it.
    beat(T(109, 41, 45), T(109, 42, 35), follow('normal', [-9, -4, 1.5], ['aldrin', 0.8], [0.2, 0.05])),
    beat(T(109, 42, 35), T(109, 43, 10), follow('wide', [-6.4, -1.8, 0.5], ['aldrin', 1])),
    // Armstrong photographing him, both in the picture.
    beat(T(109, 43, 10), T(109, 43, 30), at('wide', [-9.5, -3, 1.6], [-5.6, 1, 1.2])),
    // "Magnificent desolation": Aldrin on the ground, looking out, Eagle behind him.
    beat(T(109, 43, 30), T(109, 43, 58), moving(follow('normal', [-14, -2, 1.6], ['aldrin', 1.3], [0.25, 0.05]), [-13, -4.5, 1.4])),
    // The plaque read out (109:52:41), then Armstrong close.
    beat(T(109, 52, 36), T(109, 53, 0), at('normal', [-5.4, 5.5, 1.5], PLAQUE)),
    beat(T(109, 53, 0), T(109, 53, 26), follow('tele', [-14, 5, 1.6], ['armstrong', 1.5], [0.2, 0])),
  ],
}

// The solar wind collector, the flag, the salute, how to move, the President's call.
export const FLAG: StationShots = {
  focus: 'eagle',
  shots: takes(
    follow('wide', [-14, 0, 1.7], ['aldrin', 1.1], [0.25, 0.1]),
    at('normal', [-2, 11, 1.6], AT_FLAG),
    { ...at('tele', [120, 70, 4]), compose: [0.25, -0.05] },
    follow('normal', [-3, -6, 1.6], ['armstrong', 1.1], [-0.25, 0.05]),
  ),
  pinned: [
    // The foil unrolled toward the Sun.
    beat(T(110, 3, 25), T(110, 4, 25), at('wide', [-7, 6.5, 1.4], AT_SWC)),
    // The flag carried out, pushed in, its crossbar pulled out; Aldrin's salute.
    beat(T(110, 8, 40), T(110, 9, 30), moving(follow('normal', [-12, -1, 1.6], ['armstrong', 1.2], [0.2, 0.05]), [-12, 1.5, 1.6])),
    beat(T(110, 9, 30), T(110, 10, 30), at('normal', [-8.2, 9, 1.6], AT_FLAG)),
    beat(T(110, 10, 30), T(110, 11, 5), at('normal', [-4, 10, 1.6], AT_FLAG)),
    // Aldrin showing how to move, as the TV camera saw him, then tracked from the side.
    beat(T(110, 13, 5), T(110, 13, 50), follow('normal', [-11.2, 12.4, 1.2], ['aldrin', 1])),
    beat(T(110, 13, 50), T(110, 14, 15), follow('tele', [2, 10, 1.6], ['aldrin', 1], [0.2, 0.05])),
    // The President's call: the two by the flag, Earth over them, the TV camera's view.
    beat(T(110, 16, 5), T(110, 16, 40), at('wide', [-1, 12, 1.7], AT_FLAG)),
    beat(T(110, 16, 40), T(110, 17, 15), at('ultraWide', [-12.5, -1.5, 0.5], LOOKING_UP_AT_FLAG)),
    beat(T(110, 17, 15), T(110, 17, 40), at('normal', [-11, 11.5, 1.3], AT_FLAG)),
  ],
}

// Samples, the experiments set out and levelled, the core tubes, the way back in.
export const EXPERIMENTS: StationShots = {
  focus: 'eagle',
  shots: takes(
    follow('normal', [-9, -10, 1.6], ['armstrong', 1], [0.25, 0.05]),
    follow('wide', [0, -10, 1.4], ['aldrin', 1], [-0.25, 0.1]),
    { ...at('tele', [60, -60, 3]), compose: [-0.2, 0] },
    at('wide', [-12, -32, 1.7], [-4, -18, 0.8]),
    follow('tele', [-25, -30, 1.6], ['aldrin', 0.9], [0.2, 0]),
    follow('ultraWide', [8, 4, 1.6], ['armstrong', 1.1], [0.2, 0.05]),
  ),
  pinned: [
    // The seismometer carried out, set down, its panels opening.
    beat(T(110, 54, 50), T(110, 58, 50), moving(follow('normal', [-2, -23, 1.6], ['aldrin', 0.8], [0.2, 0.05]), [-3, -28, 1.5])),
    beat(T(110, 58, 50), T(110, 59, 20), at('normal', [3, -18, 1.6], AT_LRRR)),
    // Levelling it ("press on if you think it looks level"), then both small beside Eagle.
    beat(T(111, 4, 18), T(111, 4, 50), follow('normal', [-4.5, -28, 1.2], ['aldrin', 0.7], [-0.2, 0])),
    beat(T(111, 4, 50), T(111, 5, 25), at('wide', [-10, -31, 1.7], [-3, -14, 1])),
    // Back up the ladder, Aldrin and then Armstrong.
    beat(T(111, 27, 15), T(111, 28, 40), follow('normal', [-10, -3, 1.6], ['aldrin', 1])),
    beat(T(111, 38), T(111, 39, 13), moving(follow('wide', [-8, 3, 1.4], ['armstrong', 1.2]), [-9, 1, 1.6])),
  ],
}
