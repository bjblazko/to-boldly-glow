import type { Vec3 } from '../../math/tuples'
import type { Craft } from './apollo11Scene'
import type { ShotSpec } from './shots'
import { EAGLE_EYE, EAGLE_OUT, EAGLE_DISPLAYS, ALDRIN_SHOULDER, DSKY_DISPLAY, EAGLE_HORIZON, EAGLE_OUT_RIGHT, EAGLE_DOWN, EAGLE_AT_WINDOW, LYING_UP, COLUMBIA_EYE, COLUMBIA_CONSOLE, COLUMBIA_SIDE_WINDOW, COLUMBIA_UP_WINDOW, COLUMBIA_AT_WINDOW, COLUMBIA_OUT_DOWN, COLUMBIA_OUT_AHEAD, COLUMBIA_ACROSS, COLUMBIA_WINDOW, COLUMBIA_PRESSED, COLUMBIA_OUT_STEEP } from './cabinPoints'
import { ENGINES_M, LAUNCHER_DECK_M } from './launchSite'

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
  // Where that stretch is played as takes (time capped): one of these for each, in turn.
  takes?: PlannedShot[]
}

export interface StationShots {
  focus: Craft
  shots: PlannedShot[]
  pinned?: PinnedShot[]
}

const CM_NOSE: Vec3 = [0, 10.4, 0]
const SPS_BELL: Vec3 = [0, 0.6, 0]
const SM_SIDE_EYE: Vec3 = [2.6, 1.2, 0.9]
// Over the command module's shoulder (its cone, near the base), along its nose and on ahead.
const CM_SHOULDER: Vec3 = [2.2, 7.6, 1.0]
const AHEAD_OF_NOSE: Vec3 = [0, 18, 0]
// In the stack (Columbia's frame) the third stage hangs below: its J-2's bell from 24 m to 19 m down.
const SIVB_ENGINE: Vec3 = [0, -22, 0]
const SIVB_SIDE_EYE: Vec3 = [3.9, -17, 1.3]
// The forward footpad (the ladder's), legs out: 4.4 m out along +Z, just over its sole.
const FOOTPAD_EYE: Vec3 = [0, 0.15, 4.4]
// On the ground (m east, north of Eagle and over the ground): the foot of the ladder, the flag, the
// laser reflector (evaTimeline.ts).
const LADDER_FOOT: Vec3 = [-4.8, 0, 1.2]
const AT_FLAG: Vec3 = [-8.5, 2.6, 1.3]
const AT_LRRR: Vec3 = [-3.5, -20.8, 0.8]
// orbit(lens, [distance m, azimuth°, elevation°, drift °/s])
const orbit = (lens: ShotSpec['lens'], [distance, azimuth, elevation, drift = 0]: number[]): Extract<ShotSpec, { kind: 'orbit' }> => ({ kind: 'orbit', lens, distance, azimuth, elevation, drift })
const body = (lens: ShotSpec['lens'], which: 'earth' | 'moon' | 'sun', share: number, aside = 0.5): ShotSpec => ({ kind: 'body', lens, body: which, share, aside })
// detail(lens, point, [distance m, azimuth°, elevation°])
const detail = (lens: ShotSpec['lens'], point: Vec3, [distance, azimuth, elevation]: number[]): Extract<ShotSpec, { kind: 'detail' }> => ({ kind: 'detail', lens, point, distance, azimuth, elevation })
const hull = (lens: ShotSpec['lens'], eye: Vec3, look: Vec3): ShotSpec => ({ kind: 'hull', lens, eye, look })
// ground(lens, [east m, north m, height m], the point it looks at)
const ground = (lens: ShotSpec['lens'], [east, north, height]: number[], look?: Vec3): Extract<ShotSpec, { kind: 'ground' }> => ({ kind: 'ground', lens, east, north, height, look })
// In a cabin, held by hand; `glance`: looked at in turn after `look` (cabinMoves.ts).
type CabinSpec = Extract<ShotSpec, { kind: 'cabin' }>
const inEagle = (lens: ShotSpec['lens'], eye: Vec3, look: Vec3, glance?: Vec3[]): CabinSpec => ({ kind: 'cabin', lens, eye, look, ...(glance ? { glance } : {}) })
const inColumbia = (lens: ShotSpec['lens'], eye: Vec3, look: Vec3, glance?: Vec3[]): CabinSpec => ({ kind: 'cabin', lens, eye, look, up: LYING_UP, ...(glance ? { glance } : {}) })
const shot = (spec: ShotSpec, seconds: number, subject?: Craft): PlannedShot => ({ spec, seconds, subject })
const watch = (lens: ShotSpec['lens'], from: Vec3): Extract<ShotSpec, { kind: 'watch' }> => ({ kind: 'watch', lens, from })
type Composable = Extract<ShotSpec, { compose?: [number, number] }>
// A shot composed: its subject at that point of the picture (composition.ts); an orbit shot moving
// on to `to` over its length.
// Shot as a film (2026-12-13): a camera beside the craft placed by the Sun (shots.ts's sunAngle) -
// about 100 degrees round from it the light rakes across the hull, about 150 it comes against the
// camera and draws the craft's edges.
const SIDE_LIGHT = 105
const AGAINST_LIGHT = 150
const lit = (spec: Extract<ShotSpec, { kind: 'orbit' }>, sunAngle: number): Extract<ShotSpec, { kind: 'orbit' }> => ({ ...spec, sunAngle })
const framed = <S extends Composable>(spec: S, compose: [number, number], to?: Extract<ShotSpec, { kind: 'orbit' }>['to']): S => ({ ...spec, compose, ...(to ? { to } : {}) })
// A beat: a shot pinned to its stretch of the mission (with the shots for its takes, if it is played
// as takes).
const beat = (from: number, to: number, spec: ShotSpec, extra: { subject?: Craft; takes?: PlannedShot[] } = {}): PinnedShot => ({ from, to, spec, seconds: 0, ...extra })
// One shot for each take of a capped stretch, in turn (its seconds are the take's).
const takes = (...specs: ShotSpec[]): PlannedShot[] => specs.map((spec) => shot(spec, 7))

// The camera language (spec 2026-12-06): each station told beat by beat - a shot for each stretch
// of the mission, on the moment it shows; where a station plays as takes (its time capped, a jump
// between them), one shot for each take. The craft composed off the middle, the body it flies over in
// the picture, a move in the shot; and the beats' edges where the tour's real-time windows begin and
// end (a jump in mission time is a cut).
export const STATION_SHOTS: Record<string, StationShots> = {
  // The launch, in real time (spec 2026-12-17): the pad still, the engines lighting under the
  // launcher, the rocket rising past its tower, followed from the ground with long lenses as it rolls
  // onto its course and leans over the ocean, then from beside it through the speed of sound.
  launch: {
    focus: 'columbia',
    shots: [shot(ground('tele', [-2600, -1800, 3]), 10)],
    pinned: [
      // From the marsh south-west of the pad, the whole stack on its launcher in the morning light.
      beat(-62, -24, framed(ground('normal', [-900, -1350, 4]), [-0.2, 0])),
      // From the air west of the pad, a little above it, looking down: the whole rocket on its
      // launcher, the tower, the pad round them (the S-IC intertank arm swinging back at -16.2 s).
      beat(-24, -9, ground('wide', [-210, -110, 125], [0, 0, 62])),
      // On the launcher's deck beside the exhaust hole: the F-1s lighting.
      beat(-9, 0.2, ground('ultraWide', [16, -14, LAUNCHER_DECK_M + 1.6], [0, 0, ENGINES_M + 2])),
      // Slow motion, as NASA's high-speed cameras filmed it (apollo11Stations.ts): beside a hold-down
      // arm, its hood flying back at the release, the rocket's base lifting off it...
      beat(0.2, 0.95, ground('normal', [-3, 15, LAUNCHER_DECK_M + 2.5], [-6.2, 0, LAUNCHER_DECK_M + 4])),
      // ...and from over the tower's top down along the rocket: the arms swinging away, the rocket rising.
      beat(0.95, 3.2, ground('ultraWide', [12, 4, LAUNCHER_DECK_M + 118], [0, 6, LAUNCHER_DECK_M + 40])),
      // From high on the launcher's south-west corner, clear of the tower: the rocket rising past it.
      beat(3.2, 12, framed(ground('wide', [-34, -30, LAUNCHER_DECK_M + 62]), [0.15, 0.1])),
      // From the press site, five kilometres west: a long lens follows it, keeping it a third of the
      // picture - the roll onto its course.
      beat(12, 38, framed({ ...ground('longTele', [-5200, -1200, 6]), share: 0.42 }, [-0.25, 0])),
      // From the beach to the south: climbing away over the ocean, leaning over.
      beat(38, 62, framed({ ...ground('tele', [1500, -9000, 4]), share: 0.3 }, [0.25, 0.05])),
      // Beside it now, through the speed of sound (1:06.3) and the most pressure (1:23).
      beat(62, 90, framed(lit(orbit('wide', [260, 0, -12]), SIDE_LIGHT), [-0.3, 0.1], { distance: 180 })),
    ],
  },
  // On to orbit: the first staging seen from the second stage looking back (2:41.6), the ring
  // between them dropping away past the J-2s and the escape tower pulled off (3:12.3, 3:17.9), the
  // long burns over the Atlantic, the second staging (9:08.2) and the third stage's cutoff (11:39.3).
  ascent: {
    focus: 'columbia',
    shots: [shot(orbit('normal', [200, 140, 15]), 10)],
    pinned: [
      // Down the first stage's side at the ground falling away, in real time while the camera looks
      // down on the aerial picture round the pad (to some 13 km from it, at 1:48; past it the
      // satellite's 250 m pixels and its day's clouds would blur the view).
      beat(90, 108, hull('normal', [5.7, -62, 0.8], [5.2, -150, -6])),
      // From below and beside, looking up: the stack against the darkening sky (fast, to the staging).
      beat(108, 155, framed(lit(orbit('normal', [300, 0, -38]), SIDE_LIGHT), [0.25, 0.15], { distance: 170 })),
      // Real time from here through the escape tower (the clock's windows start and end on cuts).
      // Beside the stack, the first stage burning out.
      beat(155, 161, framed(lit(orbit('wide', [90, 0, -6]), SIDE_LIGHT), [-0.3, 0.1], { azimuth: 15 })),
      // At the joint from outside, a little below: the flash all round, sparks, the first stage's
      // retros firing as it drops away, the second stage's ullage motors, its J-2s lighting.
      beat(161, 168, framed(detail('normal', [0, -47, 0], [48, 60, -14]), [-0.2, 0.1])),
      // The reverse, from the second stage looking back as the onboard film did: the first stage
      // falling away, Earth below.
      beat(168, 186, hull('wide', [5.6, -47, 1.0], [2.5, -170, 0])),
      // The ring between the stages from outside, glowing a little in the J-2s' light.
      beat(186, 192, framed(detail('wide', [0, -46, 0], [30, -50, -18]), [0.2, 0.1])),
      // Under the second stage looking aft past its J-2s: the ring cut free in a ring of sparks,
      // dropping away, Earth below (the owner's wish, from the onboard film).
      beat(192, 197.5, hull('ultraWide', [5.6, -44, 1.0], [2.6, -95, 0])),
      // The escape tower pulled off ahead on its jettison motor's fire.
      beat(197.5, 203, framed(detail('normal', [0, 14, 0], [70, 110, 12]), [-0.2, -0.15])),
      // The long burns (fast): the stack over the Atlantic, Earth's curve under it.
      beat(203, 380, framed(lit(orbit('tele', [700, 0, 8]), AGAINST_LIGHT), [0.3, 0.15], { distance: 500 })),
      beat(380, 543, hull('wide', [5.6, -30, 0.8], [5.2, -80, -3])),
      // Real time: the joint between the second and third stages from outside - the third stage's
      // ullage motors, the flash and sparks, the second stage's retros as it falls away.
      beat(543, 549.5, framed(detail('normal', [0, -21.7, 0], [38, 70, -12]), [-0.2, 0.1])),
      // The reverse, from the third stage looking back: the second falling away, the J-2 lighting.
      beat(549.5, 560, hull('wide', [5.7, -22, 1.0], [2.0, -110, 0])),
      // On to orbit (fast).
      beat(560, 640, framed(lit(orbit('normal', [120, 0, 10]), SIDE_LIGHT), [-0.3, 0.15], { azimuth: 30 })),
      // From far above and behind, a long lens: small over the ocean.
      beat(640, 690, framed(lit(orbit('tele', [1200, 0, 40]), SIDE_LIGHT), [0.2, -0.1], { azimuth: -30 })),
      // Real time to the end: from beside, the plume going out at the cutoff, then orbit.
      beat(690, 710, framed(lit(orbit('wide', [70, 0, 12]), -SIDE_LIGHT), [-0.25, 0.1], { azimuth: -20 })),
    ],
  },
  // Parking orbit, played as takes: the whole stack over Earth, from inside, long lens, the engine,
  // Earth under it, from above, against the hull.
  earthOrbit: {
    focus: 'columbia',
    shots: takes(
      // Low beside it, the light raking along the stack, Earth's limb behind.
      framed(lit(orbit('normal', [110, 0, 6]), SIDE_LIGHT), [-0.3, 0.15], { azimuth: 25 }),
      // From the console, leaning in to the window: Earth's horizon, down at the ground, ahead.
      { ...inColumbia('wide', COLUMBIA_EYE, COLUMBIA_CONSOLE, [COLUMBIA_SIDE_WINDOW, COLUMBIA_OUT_DOWN, COLUMBIA_OUT_AHEAD]), lean: COLUMBIA_AT_WINDOW },
      // Against the Sun, a long lens: the stack's edges alight over the bright Earth.
      framed(lit(orbit('tele', [350, 0, 4]), AGAINST_LIGHT), [0.3, 0.2], { distance: 260 }),
      // From under it, the light from the other side.
      framed(lit(orbit('normal', [110, 0, -14]), -SIDE_LIGHT), [0.3, -0.15], { azimuth: -30 }),
      body('ultraWide', 'earth', 0.08, 0.6),
      // Close, swinging round toward the light: a glint running down the hull.
      framed(lit(orbit('wide', [55, 0, 20]), -125), [-0.25, -0.2], { azimuth: -35 }),
      hull('wide', SIVB_SIDE_EYE, CM_NOSE),
    ),
  },
  // The flight out of Earth orbit, beat by beat (spec 2026-12-06): the stack whole over Earth, the
  // third stage's J-2 lighting (2:44:16.2), the burn from behind and inside, its end (2:50:03),
  // Earth falling away.
  tli: {
    focus: 'columbia',
    shots: [shot(orbit('normal', [90, 120, 10]), 10)],
    pinned: [
      // The whole stack over Earth's limb, before the burn: arcing slowly round it.
      { from: T(2, 43, 15), to: T(2, 44, 16), spec: { ...lit(orbit('normal', [110, 0, 8]), SIDE_LIGHT), to: { azimuth: 20 }, compose: [-0.3, 0.15] }, seconds: 16 },
      // The J-2 lighting - to the real-time window's end exactly: the tour jumps on in mission time
  // there (a new take, a cut), and a beat across it would be cut in two.
      { from: T(2, 44, 16), to: T(2, 44, 36.2), spec: { ...detail('normal', SIVB_ENGINE, [40, 25, -10]), compose: [0.25, 0] }, seconds: 20 },
      // The burn from behind and above, Earth below, closing in.
      { from: T(2, 44, 36.2), to: T(2, 46), spec: { ...orbit('tele', [320, 160, 20]), to: { distance: 190 }, compose: [0.3, 0.2] }, seconds: 6 },
      // In Columbia, pressed into the couches: no leaning anywhere - the eye goes from the console
      // across the cabin to the right window, and back by the window up over the head.
      { from: T(2, 46), to: T(2, 47, 40), spec: inColumbia('wide', COLUMBIA_EYE, COLUMBIA_CONSOLE, [COLUMBIA_ACROSS, COLUMBIA_UP_WINDOW]), seconds: 7 },
      // From beside to the end of the burn, arcing toward its front.
      { from: T(2, 47, 40), to: T(2, 50, 10), spec: { ...lit(orbit('wide', [55, 0, 10]), -SIDE_LIGHT), to: { azimuth: 25 }, compose: [-0.3, 0.1] }, seconds: 10 },
      // On the way: Earth behind it, smaller as it climbs.
      { from: T(2, 50, 10), to: T(2, 54), spec: body('ultraWide', 'earth', 0.08, 0.6), seconds: 15 },
      // From above, the light raking across it, Earth falling away under it, arcing round.
      { from: T(2, 54), to: T(2, 58), spec: { ...lit(orbit('normal', [120, 0, 30]), SIDE_LIGHT), to: { azimuth: -30 }, compose: [-0.3, -0.15] }, seconds: 16 },
    ],
  },
  // Out of the third stage: Columbia parting from it (3:15:23), turning round, docking with Eagle in
  // it (3:24:03.7), coasting docked, pulling Eagle out (4:17:03).
  docking: {
    focus: 'columbia',
    shots: [shot(orbit('normal', [80, 80, 15]), 10)],
    pinned: [
      beat(T(3, 15), T(3, 15, 12), framed(orbit('normal', [140, 100, 15]), [-0.25, -0.1], { azimuth: 80 })),
      // The panels thrown off (3:15:23): Columbia backing off the open adapter, Eagle standing in it.
      beat(T(3, 15, 12), T(3, 15, 45), framed(lit(orbit('tele', [200, 0, 25]), SIDE_LIGHT), [0.2, -0.1])),
      beat(T(3, 15, 45), T(3, 23, 40), framed(orbit('wide', [45, 160, 25]), [0.25, -0.15], { azimuth: 200 })),
      // The last of the approach over Columbia's shoulder, along its nose to Eagle; then the probe
      // meeting Eagle's drogue, close.
      beat(T(3, 23, 40), T(3, 24, 0), hull('wide', CM_SHOULDER, AHEAD_OF_NOSE)),
      beat(T(3, 24, 0), T(3, 24, 18.7), framed(detail('normal', CM_NOSE, [30, 90, 10]), [-0.2, 0.1])),
      beat(T(3, 24, 18.7), T(3, 45), body('ultraWide', 'earth', 0.08, 0.6)),
      beat(T(3, 45), T(4, 5), framed(orbit('tele', [450, 60, 8]), [0.3, -0.1], { distance: 350 })),
      beat(T(4, 5), T(4, 16, 53), framed(orbit('normal', [70, 30, -25]), [0.25, 0.15], { azimuth: 50 })),
      beat(T(4, 16, 53), T(4, 17, 18), framed(orbit('wide', [60, 110, 20]), [-0.3, 0.1], { azimuth: 90 })),
    ],
  },
  // Three days out to the Moon: Earth behind, alone among the stars, against the hull, closing in,
  // the Moon ahead.
  coast: {
    focus: 'columbia',
    shots: [shot(orbit('normal', [70, 120, 15]), 10)],
    pinned: [
      // Small over Earth, then moving in until its side fills the picture, the light across it.
      beat(T(4, 40), T(14, 0), { ...body('wide', 'earth', 0.1, 0.5), approach: { distance: 45, elevation: 10, sunAngle: SIDE_LIGHT } } as ShotSpec),
      // The reverse: from its other side, the light still across it, now from the far side - the
      // craft on the other third of the picture.
      beat(T(14, 0), T(26, 0), framed(lit(orbit('normal', [70, 0, 15]), -SIDE_LIGHT), [0.3, 0.15], { distance: 60 })),
      beat(T(26, 0), T(40, 0), hull('ultraWide', SM_SIDE_EYE, CM_NOSE)),
      beat(T(40, 0), T(58, 0), framed(orbit('tele', [300, 40, 10]), [0.3, 0.1], { distance: 200 })),
      beat(T(58, 0), T(72, 0), body('longTele', 'moon', 0.03, 0.3)),
      // Close now: from beside and above, the Moon's limb under it.
      beat(T(72, 0), T(75, 40), framed(orbit('normal', [80, 150, 20]), [-0.3, 0.15], { azimuth: 120 })),
    ],
  },
  // Into lunar orbit: over the Moon engine first, the engine lighting (75:49:50.37), then orbits as
  // takes.
  loi: {
    focus: 'columbia',
    shots: takes(
      framed(orbit('longTele', [1500, 100, -4]), [0.3, 0.2]),
      // At the window already, the Moon's ground under it: down at it, then pressing closer to the
      // glass and craning steeply down for more of it, slowly, and on along it ahead (the first
      // take falls to the burn's beats).
      { ...inColumbia('wide', COLUMBIA_AT_WINDOW, COLUMBIA_OUT_DOWN, [COLUMBIA_OUT_STEEP, COLUMBIA_OUT_AHEAD]), lean: COLUMBIA_PRESSED },
      framed(orbit('tele', [300, 60, 12]), [-0.3, 0.15], { distance: 200 }),
      hull('ultraWide', SM_SIDE_EYE, CM_NOSE),
      framed(orbit('wide', [45, 200, 25]), [0.25, -0.2], { azimuth: 230 }),
    ),
    pinned: [
      beat(T(75, 49, 30), T(75, 49, 50.37), framed(orbit('normal', [80, 110, 10]), [-0.3, 0.15], { azimuth: 90 })),
      beat(T(75, 49, 50.37), T(75, 50, 10.37), framed(detail('normal', SPS_BELL, [30, 170, -5]), [0.25, 0])),
    ],
  },
  // Eagle parting from Columbia (100:12): from beside, out of Columbia's window; takes of Eagle on its
  // own; its descent orbit burn (101:36:14).
  undocking: {
    focus: 'eagle',
    shots: takes(
      framed(orbit('normal', [60, 60, 20]), [-0.3, 0.1], { azimuth: 90 }),
      // From below, close by a footpad: its legs out, the Moon beyond.
      framed(detail('wide', FOOTPAD_EYE, [7, 40, -15]), [-0.2, 0.1]),
      framed(orbit('longTele', [1500, 250, 5]), [0.3, 0.2]),
      framed(orbit('tele', [300, 200, 10]), [-0.3, 0.15], { distance: 220 }),
    ),
    pinned: [
      beat(T(100, 11, 30), T(100, 11, 55), framed(orbit('normal', [60, 60, 20]), [-0.3, 0.1], { azimuth: 80 })),
      // The two parting, from beside them (Eagle only metres off yet: from Columbia's window it
      // would fill the picture).
      beat(T(100, 11, 55), T(100, 12, 20), framed(orbit('wide', [35, 150, 15]), [0.25, 0.05], { distance: 50 })),
      beat(T(101, 36, 4), T(101, 36, 24), framed(orbit('wide', [50, 160, 15]), [0.3, 0.1], { azimuth: 140 })),
    ],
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
      { from: T(102, 35), to: T(102, 37, 30), spec: inEagle('normal', EAGLE_EYE, EAGLE_DISPLAYS, [EAGLE_OUT, EAGLE_HORIZON, DSKY_DISPLAY]), seconds: 19 },
      // From behind and above, the ground going by under it, pushing in.
      { from: T(102, 37, 30), to: T(102, 38, 20), spec: { ...orbit('tele', [320, 165, 18]), to: { distance: 200 }, compose: [0, -0.3] }, seconds: 6 },
      // The first program alarm: 1202 on the DSKY, the PROG lamp lit.
      { from: T(102, 38, 20), to: T(102, 39, 0), spec: inEagle('normal', ALDRIN_SHOULDER, DSKY_DISPLAY), seconds: 40 },
      // Coming down, from the side and far off, the longest lens: small over the ground's curve.
      { from: T(102, 39, 0), to: T(102, 41, 20), spec: { ...orbit('longTele', [1400, 95, 4]), compose: [0.3, 0.25] }, seconds: 19 },
      // High gate: the pitch-over to upright (102:41:35), from beside, arcing.
      { from: T(102, 41, 20), to: T(102, 42, 40), spec: { ...orbit('normal', [70, 85, 6]), to: { azimuth: 55 }, compose: [-0.3, 0.1] }, seconds: 10 },
      // Low over the ground now, from above and behind: the ground it is looking at going by.
      { from: T(102, 42, 40), to: T(102, 43, 50), spec: { ...orbit('wide', [32, 150, 30]), to: { distance: 24 }, compose: [0.25, -0.2] }, seconds: 9 },
      // Armstrong at his window, looking for a place past the boulders (in real time).
      { from: T(102, 43, 50), to: T(102, 44, 40), spec: inEagle('wide', EAGLE_EYE, EAGLE_OUT, [EAGLE_OUT_RIGHT, EAGLE_DOWN, EAGLE_HORIZON]), seconds: 50 },
      // The last hundred feet, from the ground near by, the camera following it down.
      { from: T(102, 44, 40), to: T(102, 45, 25), spec: { ...ground('normal', [70, -50, 1.7]), share: 0.22, compose: [0, 0.15] }, seconds: 45 },
      // Contact light, engine stop: low beside a footpad, the dust settling.
      { from: T(102, 45, 25), to: T(102, 46, 16), spec: { ...ground('wide', [16, -11, 0.8]), compose: [0.25, 0.2] }, seconds: 51 },
    ],
  },
  // Armstrong on the ladder and his step off the footpad (109:24:15), in one take from the
  // southwest, the ladder in Eagle's shadow.
  firstStep: {
    focus: 'eagle',
    shots: [shot(ground('wide', [40, 25, 1.6]), 10)],
    pinned: [
      beat(T(109, 23), T(109, 23, 50), framed(ground('tele', [260, -140, 12]), [-0.3, 0.1])),
      beat(T(109, 23, 50), T(109, 24, 45), ground('normal', [-12, -7, 1.6], LADDER_FOOT)),
      beat(T(109, 24, 45), T(109, 25, 15), framed(ground('wide', [18, -10, 1.3]), [0.25, 0.1])),
    ],
  },
  // The moonwalk: its moments in real time, the walking between as takes - mostly from the Sun's
  // side (east of what it looks at): the suits lit, the shadows long.
  moonwalk: {
    focus: 'eagle',
    shots: takes(
      framed(ground('wide', [8, 14, 1.7]), [-0.3, 0.1]),
      framed(ground('tele', [140, 50, 4]), [0.25, -0.05]),
      framed(ground('ultraWide', [4, -9, 1.2]), [0.3, 0.15]),
      ground('normal', [-2, 11, 1.6], AT_FLAG),
      framed(ground('wide', [10, -16, 1.5]), [-0.25, 0.1]),
      framed(ground('normal', [35, -20, 2.5]), [0.3, 0.1]),
    ),
    pinned: [
      beat(T(109, 43, 32), T(109, 43, 55), ground('normal', [-11, -6, 1.6], LADDER_FOOT)),
      beat(T(110, 10, 30), T(110, 11, 5), ground('normal', [-4, 10, 1.6], AT_FLAG)),
      beat(T(110, 16, 25), T(110, 16, 40), ground('wide', [-1, 12, 1.7], AT_FLAG)),
      beat(T(110, 59, 7), T(110, 59, 21), ground('normal', [3, -18, 1.6], AT_LRRR)),
    ],
  },
  // Collins alone, as takes: over the Moon, far off over its curve, in the cabin, the docking probe,
  // from above.
  columbiaAlone: {
    focus: 'columbia',
    shots: takes(
      framed(orbit('normal', [70, 120, 12]), [-0.3, 0.15], { azimuth: 95 }),
      framed(orbit('longTele', [2000, 240, -3]), [0.3, 0.2]),
      // Collins alone: out of his window at the Moon going by, then up at the stars.
      inColumbia('normal', COLUMBIA_EYE, COLUMBIA_SIDE_WINDOW, [COLUMBIA_UP_WINDOW]),
      framed(detail('tele', CM_NOSE, [50, 100, 10]), [0.2, 0]),
      framed(orbit('wide', [45, 200, 25]), [0.25, -0.2], { azimuth: 230 }),
    ),
  },
  // Eagle's ascent stage off the Moon (124:22:00.79): waiting on the ground, lifting off, the ground
  // falling away out of the window, climbing over the Moon.
  liftoff: {
    focus: 'eagle',
    shots: [shot(orbit('normal', [60, 120, 10]), 10)],
    pinned: [
      beat(T(124, 20), T(124, 21, 50.79), framed(ground('normal', [90, 65, 1.7]), [-0.25, 0.1])),
      // A camera standing still: the ascent stage rising out of the top of the picture, the descent
      // stage left standing.
      beat(T(124, 21, 50.79), T(124, 22, 10), ground('wide', [40, 30, 1.7], [0, 0, 8])),
      beat(T(124, 22, 10), T(124, 22, 50.79), { ...inEagle('wide', EAGLE_EYE, EAGLE_DISPLAYS, [EAGLE_OUT, EAGLE_DOWN]), lean: EAGLE_AT_WINDOW }),
      beat(T(124, 22, 50.79), T(124, 26), framed(orbit('normal', [60, 120, 10]), [-0.3, 0.15], { azimuth: 90 })),
      beat(T(124, 26), T(124, 31), framed(orbit('longTele', [1500, 200, 5]), [0.3, 0.2])),
      beat(T(124, 31), T(124, 35), inEagle('wide', EAGLE_EYE, EAGLE_DISPLAYS, [EAGLE_HORIZON, EAGLE_OUT_RIGHT])),
      beat(T(124, 35), T(124, 40), framed(orbit('tele', [300, 60, 12]), [-0.3, 0.15], { distance: 200 })),
    ],
  },
  // Eagle catching up with Columbia, as takes; its last approach out of Columbia's window and the
  // docking beside them (128:03); docked, as takes; the ascent stage cast off (130:09:31.2).
  rendezvous: {
    focus: 'eagle',
    shots: [shot(orbit('normal', [70, 30, 15]), 10)],
    pinned: [
      beat(T(125, 15), T(127, 46), framed(orbit('normal', [70, 30, 15]), [-0.3, 0.1]), {
        takes: takes(
          framed(orbit('normal', [70, 30, 15]), [-0.3, 0.1], { azimuth: 60 }),
          framed(orbit('longTele', [1500, 120, -3]), [0.3, 0.2]),
          framed(orbit('tele', [300, 40, 10]), [-0.3, 0.15], { distance: 220 }),
          inEagle('wide', EAGLE_EYE, EAGLE_DISPLAYS),
          framed(watch('normal', COLUMBIA_WINDOW), [0.2, 0]),
          framed(orbit('wide', [45, 200, 25]), [0.25, -0.2], { azimuth: 230 }),
        ),
      }),
      // Slowed (15 times real time): Eagle braking and turning its roof to Columbia, then
      // stationkeeping and moving onto the docking axis, the two from outside; then coming in, from
      // the side on a long lens, the light across them (from Columbia's window Eagle, some 15 to 30 m
      // off, filled the picture past reading).
      beat(T(127, 46), T(127, 52, 5), framed(orbit('wide', [40, 30, 15]), [-0.3, 0.1], { azimuth: 60 })),
      beat(T(127, 52, 5), T(127, 58), framed(orbit('normal', [60, 150, 10]), [-0.2, 0.05]), { subject: 'columbia' }),
      beat(T(127, 58), T(128, 2, 55), framed(lit(orbit('tele', [220, 0, 8]), SIDE_LIGHT), [0.2, 0.05]), { subject: 'columbia' }),
      beat(T(128, 2, 55), T(128, 3, 20), framed(orbit('normal', [45, 90, 12]), [-0.2, 0.1]), { subject: 'columbia' }),
      beat(T(128, 3, 20), T(130, 9, 27.2), framed(orbit('tele', [300, 60, 8]), [0.3, 0.2]), {
        subject: 'columbia',
        takes: [
          shot(framed(orbit('tele', [300, 60, 8]), [0.3, 0.2], { distance: 220 }), 7, 'columbia'),
          shot(hull('ultraWide', SM_SIDE_EYE, CM_NOSE), 7, 'columbia'),
          shot(framed(orbit('normal', [70, 130, 15]), [-0.3, 0.15], { azimuth: 110 }), 7, 'columbia'),
          shot(framed(orbit('longTele', [1500, 240, 5]), [0.3, 0.2]), 7, 'columbia'),
        ],
      }),
      beat(T(130, 9, 27.2), T(130, 11, 30), framed(orbit('normal', [70, 130, 15]), [-0.3, 0.1], { azimuth: 110 }), { subject: 'columbia' }),
    ],
  },
  // Home: over the Moon's far side, the engine lighting (135:23:42.28), the Moon falling behind, the
  // long way back, Earth ahead.
  tei: {
    focus: 'columbia',
    shots: [shot(orbit('normal', [80, 100, 10]), 10)],
    pinned: [
      beat(T(135, 23, 32), T(135, 23, 42.28), framed(orbit('normal', [80, 100, 10]), [-0.3, 0.15], { azimuth: 80 })),
      beat(T(135, 23, 42.28), T(135, 24, 2.28), framed(detail('normal', SPS_BELL, [30, 160, -8]), [0.25, 0])),
      // From behind and above as it climbs away, the Moon's face below it.
      beat(T(135, 24, 2.28), T(142, 0), framed(orbit('normal', [90, 20, 30]), [0.3, -0.2], { distance: 140 })),
      beat(T(142, 0), T(160, 0), framed(orbit('tele', [300, 160, 8]), [0.3, 0.2], { distance: 200 })),
      beat(T(160, 0), T(175, 0), hull('ultraWide', SM_SIDE_EYE, CM_NOSE)),
      beat(T(175, 0), T(188, 0), inColumbia('wide', COLUMBIA_EYE, COLUMBIA_UP_WINDOW, [COLUMBIA_ACROSS, COLUMBIA_SIDE_WINDOW])),
      beat(T(188, 0), T(194, 40), body('ultraWide', 'earth', 0.06, 0.6)),
    ],
  },
  // Entry: Earth filling the sky, the command module parting from its service module (194:49:12.7),
  // heat shield first, entry interface (195:03:05.7).
  entry: {
    focus: 'columbia',
    shots: [shot(orbit('normal', [70, 120, 10]), 10)],
    pinned: [
      beat(T(194, 45), T(194, 49, 2.7), framed(orbit('normal', [70, 120, 10]), [-0.3, 0.15], { azimuth: 100 })),
      // Over the service module to the command module, the moment before they part.
      beat(T(194, 49, 2.7), T(194, 49, 12.7), hull('ultraWide', SM_SIDE_EYE, CM_NOSE)),
      beat(T(194, 49, 12.7), T(194, 49, 27.7), framed(orbit('wide', [40, 100, 15]), [-0.25, 0.1], { azimuth: 80 })),
      beat(T(194, 49, 27.7), T(194, 53), framed(orbit('tele', [300, 30, 5]), [0.3, 0.2], { distance: 200 })),
      beat(T(194, 53), T(194, 58), body('ultraWide', 'earth', 0.05, 0.6)),
      // From ahead: the heat shield first, Earth's limb behind.
      beat(T(194, 58), T(195, 2, 50.7), framed(orbit('wide', [22, 170, 12]), [0.2, 0.1], { azimuth: 150 })),
      beat(T(195, 2, 50.7), T(195, 3, 5.7), framed(orbit('normal', [60, 160, 10]), [0.3, 0.2])),
    ],
  },
}
