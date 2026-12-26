import type { Key, Spot } from './evaTimeline'

// What Armstrong and Aldrin did on the Moon, moment by moment (evaTimeline.ts plays it): where each
// stood and what he was at there - from the Apollo Lunar Surface Journal's account and the
// air-to-ground (tape 175-AAA: its seconds are GET minus 109:24:27), facts only; the places and the
// seconds between what the sources give APPROX. A key's `act` is what he does where he stands until
// the next key; on the way to a key he lopes, or hops (`gait`), carrying what he set out with.

const T = (hours: number, minutes: number, seconds = 0) => hours * 3600 + minutes * 60 + seconds

// Eagle's ladder rungs (feet over the footpad's sole): the porch's top one and the lowest.
export const PORCH = 3.15
export const LOW_RUNG = 0.95
// Beside the flag, and the bearing toward the TV camera from it (the President's call, both in its
// picture).
const FLAG_SIDE = { armstrong: [-9.4, 2.4] as Spot, aldrin: [-7.6, 2.0] as Spot }
const TO_CAMERA = 345
// The equipment bay (MESA) left of the ladder, and the plaque on the ladder's leg.
const MESA: Spot = [-3.5, 1.7]
// Where the carrier stands to set a thing down (evaTimeline.ts's ITEM_PLACES, as far in
// front of him as he carries it), facing `bearing`: the thing lowered straight down from his hands.
function settingDown(place: Spot, reach: number, bearing: number): Spot {
  const r = (bearing * Math.PI) / 180
  return [place[0] - reach * Math.sin(r), place[1] - reach * Math.cos(r)]
}
const TV_DOWN = settingDown([-11, 12], 0.55, 315)
const FLAG_AT: Spot = [-8.5, 3]
// At the staff: Armstrong facing it, Aldrin a step back watching it pushed in and the crossbar pulled
// out (two pairs of arms round one staff read as an embrace).
const AT_STAFF = { armstrong: settingDown(FLAG_AT, 0.42, 90), aldrin: settingDown(FLAG_AT, 1.4, 330) }
const SWC_DOWN = settingDown([-3.5, 5], 0.42, 90)
const PSEP_DOWN = settingDown([-7, -26], 0.55, 180)
const LRRR_DOWN = settingDown([-3, -21], 0.5, 270)
const PLAQUE = { armstrong: [-5.3, 0.9] as Spot, aldrin: [-5.5, -0.5] as Spot }

export const ARMSTRONG: Key[] = [
  { get: T(109, 19, 16), at: { ladder: PORCH }, pose: 'climb' },
  { get: T(109, 21, 0), at: { ladder: LOW_RUNG }, pose: 'climb' },
  { get: T(109, 21, 30), at: 'pad' },
  { get: T(109, 24, 15), at: 'pad' },
  // Off the footpad: looking round, kicking the dust up with his toe, looking at his boots' prints
  // ("fine and powdery... like powdered charcoal"), a few steps ("no difficulty in moving around").
  { get: T(109, 24, 20), at: [-5.3, 0.2], facing: 270, act: 'look' },
  { get: T(109, 24, 47), at: [-5.3, 0.2], facing: 265, act: 'kick' },
  { get: T(109, 25, 6), at: [-5.3, 0.2], facing: 265, act: 'inspect' },
  { get: T(109, 25, 40), at: [-5.3, 0.2], facing: 300 },
  { get: T(109, 25, 55), at: [-6.6, 1.4], facing: 330, act: 'look' },
  { get: T(109, 26, 14), at: [-5.7, -0.5], facing: 250, act: 'photo' },
  // The contingency sample: a scoop of dust and stones into a bag, in case they had to leave at once.
  { get: T(109, 29), at: [-6.5, -0.9], facing: 250, act: 'scoop' },
  { get: T(109, 32, 40), at: [-6.5, -0.9], facing: 240, act: 'look' },
  { get: T(109, 34), at: [-5.6, 1.3], facing: 60 },
  // Photographing Aldrin coming down the ladder.
  { get: T(109, 39, 50), at: [-6.4, 2.2], facing: 110, act: 'photo' },
  { get: T(109, 44), at: [-6.4, 2.2], facing: 140, act: 'look' },
  { get: T(109, 47), at: [-7.8, -1.6], facing: 200, act: 'photo' },
  // Reading the plaque on the ladder's leg (109:52:41).
  { get: T(109, 51, 40), at: PLAQUE.armstrong, facing: 100, act: 'inspect' },
  // The TV camera off the equipment bay, out on its cable to where it watched the rest.
  { get: T(109, 53, 30), at: MESA, facing: 90, act: 'reach' },
  { get: T(109, 55), at: MESA, facing: 270, pose: 'carry' },
  { get: T(109, 59, 40), at: TV_DOWN, facing: 315, act: 'level' },
  { get: T(110, 1, 20), at: [-8, 5], facing: 200, act: 'look' },
  // The flag from the ladder, its staff pushed into the ground with Aldrin, the crossbar pulled out.
  { get: T(110, 8), at: [-4.9, 0.9], facing: 90, act: 'reach' },
  { get: T(110, 8, 30), at: [-4.9, 0.9], facing: 270, pose: 'carry' },
  { get: T(110, 9, 10), at: AT_STAFF.armstrong, facing: 90, act: 'plant' },
  { get: T(110, 10, 5), at: AT_STAFF.armstrong, facing: 90, act: 'extend' },
  { get: T(110, 10, 35), at: FLAG_SIDE.armstrong, facing: 100 },
  // Aldrin's salute, photographed.
  { get: T(110, 10, 48), at: [-9.6, 4.4], facing: 150, act: 'photo' },
  { get: T(110, 12, 30), at: [-14, 3.5], facing: 60, act: 'look' },
  // The President's call, both before the camera.
  { get: T(110, 15, 50), at: FLAG_SIDE.armstrong, facing: TO_CAMERA },
  { get: T(110, 18, 40), at: FLAG_SIDE.armstrong, facing: TO_CAMERA, act: 'look' },
  // The bulk sample, pictures round Eagle, the experiments out of its bay.
  { get: T(110, 25), at: [-6, -6], facing: 60, act: 'scoop' },
  { get: T(110, 32), at: [4, -7], facing: 330, act: 'photo' },
  { get: T(110, 40), at: [7, 2], facing: 270, act: 'photo' },
  { get: T(110, 48), at: [2.5, -3], facing: 220, act: 'reach' },
  { get: T(110, 55, 30), at: [2.5, -3], facing: 200, pose: 'carry' },
  // The laser reflector set down and levelled ("the level of alignment appears to be good").
  { get: T(110, 59, 3), at: LRRR_DOWN, facing: 270, act: 'level' },
  { get: T(111, 5), at: [-5, -15], facing: 180, act: 'scoop' },
  { get: T(111, 20), at: [-5, -15], facing: 200, act: 'photo' },
  { get: T(111, 34), at: [-5, -15], act: 'look' },
  { get: T(111, 37), at: [-5.3, 0], facing: 90 },
  { get: T(111, 38, 8), at: { ladder: LOW_RUNG }, pose: 'climb' },
  { get: T(111, 38, 58), at: { ladder: PORCH }, pose: 'climb' },
]

export const ALDRIN: Key[] = [
  { get: T(109, 39, 57), at: { ladder: PORCH }, pose: 'climb' },
  { get: T(109, 42, 40), at: { ladder: LOW_RUNG }, pose: 'climb' },
  { get: T(109, 43, 10), at: 'pad' },
  // "Beautiful view." - "Isn't that something!" - "Magnificent desolation."
  { get: T(109, 43, 47), at: 'pad' },
  { get: T(109, 43, 52), at: [-5.4, -0.9], facing: 270, act: 'look' },
  // Trying how to move: leaning the way he wants to go, a foot crossed over to keep under himself.
  { get: T(109, 46, 30), at: [-8.8, -2.8], facing: 30, act: 'look' },
  { get: T(109, 48, 10), at: [-9, 1], facing: 120, act: 'inspect' },
  { get: T(109, 50, 50), at: PLAQUE.aldrin, facing: 80, act: 'inspect' },
  { get: T(109, 53, 30), at: [-6.6, -1.2], facing: 300, act: 'look' },
  { get: T(109, 57), at: [-7.5, 2.5], facing: 180, act: 'photo' },
  // The solar wind collector: its staff pushed into the ground, its foil unrolled toward the Sun.
  { get: T(110, 2), at: [-3.4, 1.9], facing: 90, act: 'reach' },
  { get: T(110, 2, 30), at: [-3.4, 1.9], facing: 0, pose: 'carry' },
  { get: T(110, 3, 30), at: SWC_DOWN, facing: 90, act: 'plant' },
  { get: T(110, 4), at: SWC_DOWN, facing: 90, act: 'extend' },
  { get: T(110, 4, 30), at: [-4.5, 3.2], facing: 250, act: 'look' },
  { get: T(110, 9, 25), at: AT_STAFF.aldrin, facing: 330 },
  { get: T(110, 10, 35), at: FLAG_SIDE.aldrin, facing: 290 },
  { get: T(110, 10, 50), at: FLAG_SIDE.aldrin, pose: 'salute', facing: 290 },
  { get: T(110, 11, 10), at: FLAG_SIDE.aldrin, facing: 290, act: 'look' },
  // Before the TV camera, how one moves on the Moon: the lope, turning ("like a football player"),
  // the kangaroo hop.
  { get: T(110, 13, 10), at: [-7.5, 5], facing: 290 },
  { get: T(110, 13, 26), at: [-12.5, 6.5], facing: 90 },
  { get: T(110, 13, 44), at: [-8, 7.5], facing: 270, gait: 'hop' },
  { get: T(110, 14, 2), at: [-13, 5.5], facing: 60 },
  { get: T(110, 14, 22), at: [-8.5, 4.5], facing: 300, gait: 'hop' },
  { get: T(110, 15, 50), at: FLAG_SIDE.aldrin, facing: TO_CAMERA },
  { get: T(110, 18, 40), at: FLAG_SIDE.aldrin, facing: TO_CAMERA, act: 'look' },
  // His boot's print in the dust, photographed; Eagle looked over.
  { get: T(110, 21), at: [-2.2, -4.2], facing: 200, act: 'kick' },
  { get: T(110, 22), at: [-2.2, -4.2], facing: 200, act: 'photo' },
  { get: T(110, 30), at: [3, 4], facing: 230, act: 'photo' },
  { get: T(110, 38), at: [3, -0.2], facing: 250, act: 'photo' },
  { get: T(110, 52, 30), at: [3.2, -2], facing: 120, act: 'reach' },
  { get: T(110, 54), at: [3.4, -3.9], facing: 220, pose: 'carry' },
  // The seismometer set down and levelled by eye ("press on if you think it looks level").
  { get: T(110, 55, 30), at: PSEP_DOWN, facing: 180, act: 'level' },
  // The core tubes driven in (the hammer not modelled: bent over them instead).
  { get: T(111, 8, 30), at: [-2.5, -12], facing: 0, act: 'level' },
  { get: T(111, 20, 11), at: [-3.6, 4.4], facing: 90, act: 'reach' },
  { get: T(111, 26, 24), at: [-5.3, 0.4], facing: 90 },
  { get: T(111, 27, 23), at: { ladder: LOW_RUNG }, pose: 'climb' },
  { get: T(111, 28, 30), at: { ladder: PORCH }, pose: 'climb' },
]
