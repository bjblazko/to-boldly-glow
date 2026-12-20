import type { TourStation } from './apollo11Clock'

// The Apollo 11 tour's stations (spec 2026-11-23-apollo11-tour-design.md; the launch and the climb
// to orbit: 2026-12-17-apollo11-launch-design.md): each one's stretch of
// the mission (GET), its length in the tour and the moments it shows in real time - an event's
// moment with some seconds before and after it. In orbit time runs at most 90 times real time (in
// takes, cut together): sped up further an orbit whirls round the picture. Times from apollo11Events.ts (Apollo by the
// Numbers); the path ends at entry interface, so the last station does too.

const T = (hours: number, minutes: number, seconds = 0) => hours * 3600 + minutes * 60 + seconds
// A real-time window around a moment: `before` and `after` seconds.
const around = (moment: number, before: number, after: number) => ({ from: moment - before, to: moment + after })

export const APOLLO11_STATIONS: TourStation[] = [
  // Time for the narrator (stations' leads: every station is read out before the first recording
  // from the time is heard, apollo11Voice.test.ts) - the pictures run on longer before it, slower or
  // from earlier, rather than the voice talking over the radio.
  // From a minute before the launch (the countdown's recording from 8.3 s before it) to past the
  // moment of most aerodynamic pressure (1:23), all in real time.
  // Real time, but the release and the first seconds of the rise in slow motion (a quarter speed).
  { id: 'launch', from: -62, to: 90, seconds: 161, realTime: [{ from: -62, to: 0.2 }, { from: 0.2, to: 3.2, rate: 0.25 }, { from: 3.2, to: 90 }] },
  // On to orbit: the ground falling away while the sharp aerial picture is under the camera, the
  // first staging (2:41.6), the ring between the stages cast off (3:12.3) and the escape tower
  // (3:17.9), the second staging (9:08.2), the third stage's cutoff (11:39.3) in real time (the
  // launch vehicle report's times).
  {
    id: 'ascent',
    from: 90,
    to: T(0, 11, 49.33),
    seconds: 191,
    // The look down at the ground, the stagings, the ring and the escape tower in real time, each
    // window starting and ending on a cut (stationShots.ts), and the last seconds to orbit: no
    // speeding up within a shot.
    // From the look down to past the first staging all of it (the narrator's lead).
    realTime: [{ from: 90, to: 203 }, { from: 543, to: 560 }, { from: 690, to: T(0, 11, 49.33) }],
  },
  { id: 'earthOrbit', from: T(0, 11, 49.33), to: T(2, 43, 15), seconds: 50, maxRate: 90 },
  // To the stack coasting out, some minutes after the burn (the docking station takes it up at 3:15).
  { id: 'tli', from: T(2, 43, 15), to: T(2, 58), seconds: 135, realTime: [around(T(2, 44, 16.2), 61.2, 20)] },
  // To Eagle pulled out of the third stage (the evasive manoeuvre after it is left out).
  {
    id: 'docking',
    from: T(3, 15),
    to: T(4, 17, 18),
    seconds: 180,
    // Columbia's turn round and its way back in to Eagle slowed to twelve times real time (at the
    // pace of the rest they flashed past in seconds).
    realTime: [around(T(3, 15, 23), 23, 22), { from: T(3, 15, 45), to: T(3, 23, 38.7), rate: 12 }, around(T(3, 24, 3.7), 25, 15), around(T(4, 17, 3), 10, 15)],
  },
  { id: 'coast', from: T(4, 40), to: T(75, 40), seconds: 60 },
  { id: 'loi', from: T(75, 49, 30), to: T(80, 20), seconds: 70, maxRate: 90, realTime: [around(T(75, 49, 50.37), 20.37, 20)] },
  { id: 'undocking', from: T(100, 11, 30), to: T(101, 36, 24), seconds: 90, maxRate: 90, realTime: [around(T(100, 12), 30, 20), around(T(101, 36, 14), 10, 10)] },
  // With the first program alarm (1202, 102:38:26) in real time to Houston's "we're go on that
  // alarm", and from Armstrong's look out for a place to land on to "we're breathing again".
  // The way down to the alarm slowed for the narrator (some five times real time).
  { id: 'landing', from: T(102, 33), to: T(102, 46, 16), seconds: 294, maxRate: 90, realTime: [{ from: T(102, 33), to: T(102, 38, 10), rate: 310 / 60 }, { from: T(102, 38, 10), to: T(102, 39, 0) }, { from: T(102, 43, 50), to: T(102, 46, 16) }] },
  // Armstrong down the ladder and his first minutes on the ground, in real time: the step, the dust
  // kicked, looked at, his first steps.
  { id: 'firstStep', from: T(109, 23), to: T(109, 26, 15), seconds: 170, realTime: [{ from: T(109, 23, 30), to: T(109, 26, 15) }] },
  // The moonwalk in three stations (2026-12-20; spec 2026-11-29), their moments in real time with
  // the air-to-ground from them, the minutes between in takes at no more than four times real time (cut
  // together, as a film of it would be: the two moving as they did, not hurried). Aldrin down the ladder ("magnificent
  // desolation"), the plaque read out.
  {
    id: 'moonwalk',
    from: T(109, 40),
    to: T(110, 2),
    seconds: 205,
    maxRate: 4,
    realTime: [{ from: T(109, 40), to: T(109, 42, 20), rate: 4 }, { from: T(109, 42, 20), to: T(109, 43, 58) }, { from: T(109, 52, 36), to: T(109, 53, 26) }],
  },
  // The solar wind collector, the flag pushed in, Aldrin's salute, how to move, the President's call.
  {
    id: 'flag',
    from: T(110, 2),
    to: T(110, 20),
    seconds: 288,
    maxRate: 4,
    realTime: [
      { from: T(110, 3, 25), to: T(110, 4, 25), rate: 4 },
      { from: T(110, 8, 40), to: T(110, 10, 30), rate: 3 },
      { from: T(110, 10, 30), to: T(110, 11, 5) },
      { from: T(110, 13, 5), to: T(110, 14, 15) },
      { from: T(110, 16, 5), to: T(110, 17, 40) },
    ],
  },
  // The experiments carried out and set up, the seismometer levelled, the way back in.
  {
    id: 'experiments',
    from: T(110, 20),
    to: T(111, 40),
    seconds: 272,
    maxRate: 4,
    realTime: [
      { from: T(110, 54, 50), to: T(110, 58, 50), rate: 4 },
      { from: T(110, 58, 50), to: T(110, 59, 20) },
      { from: T(111, 4, 18), to: T(111, 5, 25) },
      { from: T(111, 27, 15), to: T(111, 28, 40), rate: 4 },
      { from: T(111, 38), to: T(111, 39, 13), rate: 2 },
    ],
  },
  { id: 'columbiaAlone', from: T(111, 40), to: T(124, 10), seconds: 35, maxRate: 90 },
  { id: 'liftoff', from: T(124, 20), to: T(124, 40), seconds: 164, maxRate: 90, realTime: [{ from: T(124, 20), to: T(124, 21, 50.79), rate: 110.79 / 50 }, around(T(124, 22, 0.79), 10, 50)] },
  // On to the ascent stage cast off: Eagle drifting away (130:09:31.2).
  { id: 'rendezvous', from: T(125, 15), to: T(130, 11, 30), seconds: 240, maxRate: 90, realTime: [{ from: T(127, 46), to: T(128, 2, 30), rate: 15 }, around(T(128, 3), 30, 20), around(T(130, 9, 31.2), 4, 56)] },
  { id: 'tei', from: T(135, 23, 32), to: T(194, 40), seconds: 70, realTime: [around(T(135, 23, 42.28), 10.28, 20)] },
  { id: 'entry', from: T(194, 45), to: T(195, 3, 5.7), seconds: 154, realTime: [{ from: T(194, 45), to: T(194, 49, 2.7), rate: 242.7 / 52.5 }, around(T(194, 49, 12.7), 10, 15), around(T(195, 3, 5.7), 15, 0)] },
]

// The original audio at its station: the Apollo 11 lesson's clips (learn/lessons/apollo11Audio.json).
export const APOLLO11_ORIGINAL: Partial<Record<string, string>> = { launch: 'launch', tli: 'tli', landing: 'landing', firstStep: 'surface', liftoff: 'liftoff' }
