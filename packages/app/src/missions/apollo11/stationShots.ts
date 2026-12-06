import type { Vec3 } from '../../math/tuples'
import type { Craft } from './apollo11Scene'
import type { ShotSpec } from './shots'

// Each station's shots, in order: a list played round, each for its seconds, cut hard from one to
// the next - and moments pinned to the mission time (the landing's last seconds from the ground).
// Points on the models (m, their own frames, +Y up their axis): Columbia's nose and engine bell,
// the third stage's engine below it in the stack, Eagle's top and its ladder side. APPROX.

const T = (hours: number, minutes: number, seconds = 0) => hours * 3600 + minutes * 60 + seconds

export interface PlannedShot {
  spec: ShotSpec
  seconds: number
  // Whose shot it is (the station's own craft where not given).
  subject?: Craft
}

export interface PinnedShot extends PlannedShot {
  // Mission time (GET) it covers.
  from: number
  to: number
}

export interface StationShots {
  focus: Craft
  shots: PlannedShot[]
  pinned?: PinnedShot[]
}

const CM_NOSE: Vec3 = [0, 10.4, 0]
const HEAT_SHIELD: Vec3 = [0, 7.2, 0]
const SPS_BELL: Vec3 = [0, 0.6, 0]
const SM_SIDE_EYE: Vec3 = [2.6, 1.2, 0.9]
// In the stack (Columbia's frame) the third stage hangs below: its J-2's bell from 24 m to 19 m down.
const SIVB_ENGINE: Vec3 = [0, -22, 0]
const SIVB_SIDE_EYE: Vec3 = [3.9, -17, 1.3]
const LM_TOP: Vec3 = [0, 6.8, 0]
const LM_LADDER: Vec3 = [0, 1.4, 4.3]
const FOOTPAD_EYE: Vec3 = [4.6, 0.6, 4.6]
// In the cabins (the vehicle lessons' cockpits, their models' frames): in Eagle the Commander
// standing at his window on the right (+X), eyes 5.28 m up - out of it, forward and down, at his
// flight displays; in Columbia the
// Commander lying on the left couch (-X), as the lesson has him - up at the main display console,
// and out of his window, the one open way from there: left, forward (+Y) and toward the hatch
// (found by casting rays through NASSP's cockpit).
const EAGLE_EYE: Vec3 = [0.5, 5.28, 0.95]
const EAGLE_OUT: Vec3 = [0.8, 4.0, 3.4]
const EAGLE_DISPLAYS: Vec3 = [0.23, 5.21, 1.72]
// Over Aldrin's shoulder (the LM Pilot stood on the left, -X) at the DSKY's display (its upper half,
// 4.71 m up), close.
const ALDRIN_SHOULDER: Vec3 = [-0.3, 5.15, 1.05]
const DSKY_DISPLAY: Vec3 = [0, 4.707, 1.494]
// Lying on the couch, up is toward the head - toward the side hatch (+Z).
const LYING_UP: Vec3 = [0, 0, 1]
const COLUMBIA_EYE: Vec3 = [-0.5, 8.5, 0.95]
const COLUMBIA_CONSOLE: Vec3 = [-0.5, 8.82, 0.62]
const COLUMBIA_WINDOW_EYE: Vec3 = [-0.3, 8.45, 0.8]
const COLUMBIA_AHEAD: Vec3 = [-1.54, 9.65, 1.8]
// On the ground (m east, north of Eagle and over the ground): the foot of the ladder, the flag, the
// laser reflector (evaTimeline.ts).
const LADDER_FOOT: Vec3 = [-4.8, 0, 1.2]
const AT_FLAG: Vec3 = [-8.5, 2.6, 1.3]
const AT_LRRR: Vec3 = [-3.5, -20.8, 0.8]
// From Columbia's left rendezvous window, ahead along its nose.
const COLUMBIA_WINDOW: Vec3 = [0.6, 10.2, 0.4]

// orbit(lens, [distance m, azimuth°, elevation°, drift °/s])
const orbit = (lens: ShotSpec['lens'], [distance, azimuth, elevation, drift = 0]: number[]): Extract<ShotSpec, { kind: 'orbit' }> => ({ kind: 'orbit', lens, distance, azimuth, elevation, drift })
const body = (lens: ShotSpec['lens'], which: 'earth' | 'moon' | 'sun', share: number, aside = 0.5): ShotSpec => ({ kind: 'body', lens, body: which, share, aside })
// detail(lens, point, [distance m, azimuth°, elevation°])
const detail = (lens: ShotSpec['lens'], point: Vec3, [distance, azimuth, elevation]: number[]): Extract<ShotSpec, { kind: 'detail' }> => ({ kind: 'detail', lens, point, distance, azimuth, elevation })
const hull = (lens: ShotSpec['lens'], eye: Vec3, look: Vec3): ShotSpec => ({ kind: 'hull', lens, eye, look })
// ground(lens, [east m, north m, height m], the point it looks at)
const ground = (lens: ShotSpec['lens'], [east, north, height]: number[], look?: Vec3): Extract<ShotSpec, { kind: 'ground' }> => ({ kind: 'ground', lens, east, north, height, look })
const inEagle = (lens: ShotSpec['lens'], eye: Vec3, look: Vec3): ShotSpec => ({ kind: 'cabin', lens, eye, look })
const inColumbia = (lens: ShotSpec['lens'], eye: Vec3, look: Vec3): ShotSpec => ({ kind: 'cabin', lens, eye, look, up: LYING_UP })
const shot = (spec: ShotSpec, seconds: number, subject?: Craft): PlannedShot => ({ spec, seconds, subject })

// Mostly cameras near by in good light - from the side, a little from behind, as at the landing's
// long-lens view - now and then a close-up or one against the hull, and a far shot at most once a
// station: a figure used rarely. Over the Moon the far shot is a long lens from a kilometre or two,
// just below the craft's height: the craft small against black sky over the Moon's horizon (a body
// shot there would show only grey ground).
export const STATION_SHOTS: Record<string, StationShots> = {
  earthOrbit: {
    focus: 'columbia',
    shots: [shot(orbit('tele', [350, 60, 8]), 7), shot(hull('wide', SIVB_SIDE_EYE, CM_NOSE), 6), shot(orbit('normal', [80, 150, 20]), 7), shot(body('ultraWide', 'earth', 0.04, 0.6), 7), shot(orbit('wide', [40, 40, -15]), 6), shot(detail('normal', SIVB_ENGINE, [30, 30, -20]), 6)],
  },
  // The flight out of Earth orbit, beat by beat (spec 2026-12-06): the stack whole over Earth, the
  // third stage's J-2 lighting (2:44:16.2), the burn from behind and inside, its end (2:50:03),
  // Earth falling away.
  tli: {
    focus: 'columbia',
    shots: [shot(orbit('normal', [90, 120, 10]), 10)],
    pinned: [
      // The whole stack over Earth's limb, before the burn: arcing slowly round it.
      { from: T(2, 44), to: T(2, 44, 16), spec: { ...orbit('normal', [110, 120, 12]), to: { azimuth: 100 }, compose: [-0.3, 0.15] }, seconds: 16 },
      // The J-2 lighting - to the real-time window's end exactly: the tour jumps on in mission time
  // there (a new take, a cut), and a beat across it would be cut in two.
      { from: T(2, 44, 16), to: T(2, 44, 36.2), spec: { ...detail('normal', SIVB_ENGINE, [40, 25, -10]), compose: [0.25, 0] }, seconds: 20 },
      // The burn from behind and above, Earth below, closing in.
      { from: T(2, 44, 36.2), to: T(2, 46), spec: { ...orbit('tele', [320, 160, 20]), to: { distance: 190 }, compose: [0.3, 0.2] }, seconds: 6 },
      // In Columbia, pressed into the couches.
      { from: T(2, 46), to: T(2, 47, 40), spec: inColumbia('wide', COLUMBIA_EYE, COLUMBIA_CONSOLE), seconds: 7 },
      // From beside to the end of the burn, arcing toward its front.
      { from: T(2, 47, 40), to: T(2, 50, 10), spec: { ...orbit('wide', [55, 100, 8]), to: { azimuth: 70 }, compose: [-0.3, 0.1] }, seconds: 10 },
      // On the way: Earth behind it, smaller as it climbs.
      { from: T(2, 50, 10), to: T(2, 54), spec: body('ultraWide', 'earth', 0.08, 0.6), seconds: 15 },
      // From ahead and above, looking back: the stack coming on, Earth under it, arcing round.
      { from: T(2, 54), to: T(2, 58), spec: { ...orbit('normal', [120, 150, 35]), to: { azimuth: 120 }, compose: [-0.3, -0.15] }, seconds: 16 },
    ],
  },
  docking: {
    focus: 'columbia',
    // The last of the approach to Eagle in the third stage, out of Columbia's window.
    pinned: [{ from: T(3, 23, 40), to: T(3, 24, 5), spec: inColumbia('ultraWide', COLUMBIA_WINDOW_EYE, COLUMBIA_AHEAD), seconds: 25 }],
    shots: [shot(orbit('normal', [60, 70, 15]), 7), shot(detail('tele', CM_NOSE, [60, 80, 5]), 6), shot(orbit('tele', [250, 200, 15]), 7), shot(orbit('wide', [30, 100, -20]), 6), shot(body('ultraWide', 'earth', 0.03, 0.6), 6)],
  },
  coast: {
    focus: 'columbia',
    shots: [shot(orbit('tele', [300, 40, 10]), 7), shot(body('longTele', 'moon', 0.03, 0.3), 8), shot(orbit('normal', [70, 120, 15]), 7), shot(hull('ultraWide', SM_SIDE_EYE, CM_NOSE), 6)],
  },
  loi: {
    focus: 'columbia',
    shots: [shot(orbit('tele', [350, 120, 5]), 7), shot(detail('normal', SPS_BELL, [30, 170, -5]), 6), shot(inColumbia('wide', COLUMBIA_EYE, COLUMBIA_CONSOLE), 6), shot(orbit('normal', [70, 60, 10]), 7), shot(orbit('longTele', [1500, 100, -4]), 7), shot(orbit('wide', [40, 200, -10]), 6)],
  },
  undocking: {
    focus: 'eagle',
    shots: [shot(orbit('normal', [60, 60, 20]), 7), shot({ kind: 'watch', lens: 'wide', from: COLUMBIA_WINDOW }, 7), shot(orbit('tele', [300, 200, 10]), 7), shot(detail('normal', FOOTPAD_EYE, [20, 40, 10]), 6), shot(orbit('longTele', [1500, 250, -3]), 7)],
  },
  // The pilot of the camera language (spec 2026-12-06): the landing told beat by beat, each shot
  // pinned to its stretch of the mission - no loop. Eagle came in from the east, flying west, the
  // Sun low in the east behind it: the cameras on the ground stand east of it, the Sun at their back.
  landing: {
    focus: 'eagle',
    shots: [shot(orbit('normal', [80, 80, 10]), 10)],
    pinned: [
      // Powered descent, engine first: from beside and above, the Moon's face below, arcing round.
      { from: T(102, 33), to: T(102, 35), spec: { ...orbit('normal', [90, 60, 14]), to: { distance: 60, azimuth: 100 }, compose: [-0.3, 0.3] }, seconds: 15 },
      // The two at their displays.
      { from: T(102, 35), to: T(102, 37, 30), spec: inEagle('normal', EAGLE_EYE, EAGLE_DISPLAYS), seconds: 19 },
      // From behind and above, the ground going by under it, pushing in.
      { from: T(102, 37, 30), to: T(102, 38, 20), spec: { ...orbit('tele', [320, 165, 18]), to: { distance: 200 }, compose: [0, -0.3] }, seconds: 6 },
      // The first program alarm: 1202 on the DSKY, the PROG lamp lit.
      { from: T(102, 38, 20), to: T(102, 38, 50), spec: inEagle('normal', ALDRIN_SHOULDER, DSKY_DISPLAY), seconds: 30 },
      // Coming down, from the side and far off, the longest lens: small over the ground's curve.
      { from: T(102, 38, 50), to: T(102, 41, 20), spec: { ...orbit('longTele', [1400, 95, 4]), compose: [0.3, 0.25] }, seconds: 19 },
      // High gate: the pitch-over to upright (102:41:35), from beside, arcing.
      { from: T(102, 41, 20), to: T(102, 42, 40), spec: { ...orbit('normal', [70, 85, 6]), to: { azimuth: 55 }, compose: [-0.3, 0.1] }, seconds: 10 },
      // Low over the ground now, from above and behind: the ground it is looking at going by.
      { from: T(102, 42, 40), to: T(102, 43, 50), spec: { ...orbit('wide', [32, 150, 30]), to: { distance: 24 }, compose: [0.25, -0.2] }, seconds: 9 },
      // Armstrong at his window, looking for a place past the boulders (in real time).
      { from: T(102, 43, 50), to: T(102, 44, 40), spec: inEagle('wide', EAGLE_EYE, EAGLE_OUT), seconds: 50 },
      // The last hundred feet, from the ground near by, the camera following it down.
      { from: T(102, 44, 40), to: T(102, 45, 25), spec: { ...ground('normal', [70, -50, 1.7]), share: 0.22, compose: [0, 0.15] }, seconds: 45 },
      // Contact light, engine stop: low beside a footpad, the dust settling.
      { from: T(102, 45, 25), to: T(102, 46, 10), spec: { ...ground('wide', [16, -11, 0.8]), compose: [0.25, 0.2] }, seconds: 45 },
    ],
  },
  firstStep: {
    focus: 'eagle',
    shots: [shot(ground('wide', [40, 25, 1.6]), 8), shot(detail('normal', LM_LADDER, [12, 180, 5]), 7), shot(ground('ultraWide', [12, -8, 1.2]), 7), shot(ground('tele', [-260, 140, 12]), 7)],
    // Armstrong's step off the footpad, from the southwest, the ladder in Eagle's shadow.
    pinned: [{ from: T(109, 23, 55), to: T(109, 24, 45), spec: ground('normal', [-12, -7, 1.6], LADDER_FOOT), seconds: 50 }],
  },
  // Mostly from the Sun's side (east of what it looks at): the suits lit, the shadows long.
  moonwalk: {
    focus: 'eagle',
    shots: [shot(ground('wide', [8, 14, 1.7]), 7), shot(ground('tele', [70, 25, 3]), 7), shot(ground('ultraWide', [4, -9, 1.2]), 6), shot(ground('normal', [-2, 11, 1.6], AT_FLAG), 6)],
    pinned: [
      { from: T(109, 43, 32), to: T(109, 43, 55), spec: ground('normal', [-11, -6, 1.6], LADDER_FOOT), seconds: 23 },
      { from: T(110, 10, 30), to: T(110, 11, 5), spec: ground('normal', [-4, 10, 1.6], AT_FLAG), seconds: 35 },
      { from: T(110, 16, 25), to: T(110, 16, 40), spec: ground('wide', [-1, 12, 1.7], AT_FLAG), seconds: 15 },
      { from: T(110, 59, 7), to: T(110, 59, 21), spec: ground('normal', [3, -18, 1.6], AT_LRRR), seconds: 14 },
    ],
  },
  columbiaAlone: {
    focus: 'columbia',
    shots: [shot(orbit('tele', [350, 60, 10]), 9), shot(orbit('longTele', [2000, 240, -3]), 9), shot(orbit('normal', [60, 150, 15]), 8), shot(detail('tele', CM_NOSE, [50, 100, 10]), 6)],
  },
  liftoff: {
    focus: 'eagle',
    shots: [shot(orbit('normal', [60, 120, 10]), 7), shot(orbit('tele', [400, 200, -5]), 7), shot(inEagle('wide', EAGLE_EYE, EAGLE_DISPLAYS), 6), shot(detail('normal', LM_TOP, [20, 60, 30]), 6), shot(orbit('longTele', [1500, 300, -3]), 7)],
    pinned: [
      { from: T(124, 21, 50), to: T(124, 22, 30), spec: ground('wide', [60, 45, 1.7]), seconds: 40 },
      // Out of the window as the ground falls away.
      { from: T(124, 22, 30), to: T(124, 22, 51), spec: inEagle('wide', EAGLE_EYE, EAGLE_OUT), seconds: 21 },
    ],
  },
  rendezvous: {
    focus: 'eagle',
    shots: [shot(orbit('tele', [300, 40, 10]), 7), shot({ kind: 'watch', lens: 'normal', from: COLUMBIA_WINDOW }, 7), shot(orbit('wide', [40, 200, 20]), 7), shot(orbit('tele', [1000, 120, 5]), 7), shot(orbit('normal', [70, 30, 15]), 6)],
    pinned: [
      // Eagle coming in, out of Columbia's window; then the docking from beside.
      { from: T(128, 2, 30), to: T(128, 2, 55), spec: inColumbia('ultraWide', COLUMBIA_WINDOW_EYE, COLUMBIA_AHEAD), seconds: 25, subject: 'columbia' },
      { from: T(128, 2, 55), to: T(128, 3, 20), spec: orbit('normal', [45, 90, 12]), seconds: 25, subject: 'columbia' },
      // Docked (Eagle no craft of its own), on to the casting off; then Eagle drifting away.
      { from: T(128, 3, 20), to: T(130, 9, 27), spec: orbit('tele', [300, 60, 8]), seconds: 30, subject: 'columbia' },
      { from: T(130, 9, 27), to: T(130, 10, 30), spec: orbit('normal', [70, 130, 15]), seconds: 30, subject: 'columbia' },
    ],
  },
  tei: {
    focus: 'columbia',
    shots: [shot(orbit('tele', [300, 160, 5]), 7), shot(detail('normal', SPS_BELL, [30, 160, -8]), 6), shot(orbit('wide', [45, 60, 10]), 7), shot(body('ultraWide', 'moon', 0.03, 0.6), 7), shot(hull('ultraWide', SM_SIDE_EYE, CM_NOSE), 6), shot(inColumbia('wide', COLUMBIA_EYE, COLUMBIA_CONSOLE), 6)],
  },
  entry: {
    focus: 'columbia',
    shots: [shot(orbit('normal', [60, 120, 10]), 7), shot(body('ultraWide', 'earth', 0.05, 0.6), 7), shot(inColumbia('wide', COLUMBIA_EYE, COLUMBIA_CONSOLE), 6), shot(orbit('tele', [300, 30, 5]), 6), shot(detail('normal', HEAT_SHIELD, [20, 20, 10]), 6), shot(orbit('wide', [35, 200, 15]), 6)],
  },
}
