import type { Vec3 } from '../../math/tuples'
import type { Apollo11Scene, Craft } from './apollo11Scene'
import type { Framing } from './chaseShot'
import type { Visible } from './composition'
import { craftAt, type CraftCast } from './craftChoreography'
import { actorMatrix } from '../../learn/apolloRoute/closeupChoreography'
import type { mat4 } from 'gl-matrix'
import { craftPlaceKm, craftTurns } from './craftTurns'
import { shotAt, type Take } from './director'
import { aim, flipShot, frame, sunInFrameOf, type ShotContext, type ShotSpec } from './shots'
import { cutShift, type ShotView } from './cutAngle'
import { sunlit } from './craftPass'
import { STATION_SHOTS } from './stationShots'
import { ORBIT_INSERTION, S_IC_SEPARATION, S_II_SEPARATION, TOWER_JETTISON } from './launchCast'
import { padFrame } from './launchSite'

// The tour's camera at a moment: the director's shot for the station, framed on its craft. The
// scene is centred on that craft first (its floating origin).

export interface TourCamera {
  framing: Framing
  // Changes at a cut.
  shotKey: string
  subject: Craft
  // The subject's middle (km) and its size (m): where it is in the picture, and how big.
  aimKm: Vec3
  sizeM: number
  // The shot as it was framed (after the stand-ins for the dark and for a craft too far to watch).
  spec: ShotSpec
}

// How big each craft is (m), for a shot's share of the picture: the stack in Earth orbit, Columbia
// with Eagle docked, Columbia, Eagle.
// And its middle (m, model frame: the stack hangs the third stage below Columbia, Eagle docked
// sits above its nose).
function sizeOf(scene: Apollo11Scene, subject: Craft): { size: number; centre: Vec3 } {
  if (subject === 'eagle') return { size: 9.7, centre: [0, 2.7, 0] }
  if (scene.get < ORBIT_INSERTION) return climbingSize(scene.get)
  const cast = craftAt(scene.get)
  const models = cast.columbia.map((actor) => actor.model)
  if (models.includes('saturnV')) return { size: 37, centre: [0, -12, 0] }
  // Docked, or Eagle close by in Columbia's frame (the undocking, the last approach): the pair.
  const pair = models.includes('lm') || cast.eagle?.frame === 'columbia'
  return pair ? { size: 20, centre: [0, 9, 0] } : { size: 11, centre: [0, 5, 0] }
}

// On the climb the Saturn V shortens as it drops its stages: from the F-1s (91.5 m below Columbia's
// frame) to the escape tower's tip (19 m above); without the first stage from the S-II's base (49 m
// below); without the second, the third stage and spacecraft as in Earth orbit.
function climbingSize(get: number): { size: number; centre: Vec3 } {
  const top = get < TOWER_JETTISON ? 19 : 11
  const bottom = get < S_IC_SEPARATION ? -91.5 : get < S_II_SEPARATION ? -49.5 : -24.5
  return { size: top - bottom, centre: [0, (top + bottom) / 2, 0] }
}

// A shot keeps the directions it started with - along the craft's way and up - for as long as it
// runs: in sped-up time an orbit turns those round in seconds, and a camera tied to them would
// whirl the stars round the picture. Kept between frames by the tour.
export interface ShotMemory {
  key: string
  velocity: Vec3
  up: Vec3
  // Which side of the craft it stands on (shots.ts's flipShot), and whether it goes round with the
  // orbit.
  flipped: boolean
  // Where the Sun stood, in the orbit frame (shots.ts's sunInFrameOf).
  sun: Vec3
  follows: boolean
  // In a body's shadow when it started (it is shot against the Sun).
  inShadow: boolean
  // Degrees turned round the craft at the cut, apart from the last shot (cutAngle.ts).
  turnedBy?: number
  // Eagle docked when it started: the pair filmed until the next cut (also as they part).
  pair?: boolean
}

// The director's shot; a jump in mission time between takes is a cut, as a new shot is.
function directed(at: { stationId: string; stationSeconds: number; get: number; take?: number; piece?: Omit<Take, 'index'> }): ReturnType<typeof shotAt> {
  const take = at.take ?? 0
  const shot = shotAt(at.stationId, at.stationSeconds, at.get, at.piece && { ...at.piece, index: take })
  return { ...shot, key: `${shot.key}/${take}` }
}

export function tourCamera(scene: Apollo11Scene, at: { stationId: string; stationSeconds: number; get: number; take?: number; piece?: Omit<Take, 'index'>; inOrbit?: boolean; aspect?: number; visible?: Visible }, memory: { shot: ShotMemory | null; groundAt?: ShotContext['groundAt']; last?: ShotView }): TourCamera | null {
  const running = directed(at)
  const subject: Craft = running.shot.subject ?? STATION_SHOTS[at.stationId].focus
  scene.setMoment(at.get, subject)
  const cut = memory.shot?.key !== running.key
  const pair = cut ? dockedEagle(subject, at.get) : memory.shot!.pair === true
  const found = shotContext(scene, { subject, pair }, running.seconds)
  if (!found) return null
  // Round the pad there is no Moon's ground to stand on.
  const groundAt = at.get < ORBIT_INSERTION ? undefined : memory.groundAt
  const context = { ...found, length: running.length, tourSeconds: at.stationSeconds, aspect: at.aspect, visible: at.visible, groundAt, get: at.get }
  // In orbit the camera goes round with it, as the craft does (the ground stays put below); on the
  // way between Earth and the Moon, and nearly at rest (on the ground, touching down), it keeps the
  // directions the shot started with. Decided at the cut, with the side it stands on.
  if (cut) memory.shot = { ...rememberShot(running, context, at.inOrbit === true), pair }
  const chosen = watchable(running.shot.spec, context)
  const spec = memory.shot!.inShadow ? inTheDark(chosen, context.size) : chosen
  const framing = aboveGround(shotFraming(spec, context, memory, cut), scene, groundAt)
  return { framing, shotKey: running.key, subject, aimKm: aim(context), sizeM: context.size, spec }
}

// The shot framed with what it kept from its cut - turned apart from the last shot there, if it
// stood too near it (cutAngle.ts) - and remembered as the last.
function shotFraming(spec: ShotSpec, context: ShotContext, memory: { shot: ShotMemory | null; last?: ShotView }, cut: boolean): Framing {
  const shot = memory.shot!
  const kept = { ...context, flipped: shot.flipped, sunAtCut: shot.sun }
  const steady = shot.follows ? kept : { ...kept, velocity: shot.velocity, up: shot.up }
  if (cut) shot.turnedBy = cutShift(memory.last, (turnedBy) => viewOf(frame(spec, { ...steady, turnedBy }), steady))
  const framing = frame(spec, { ...steady, turnedBy: shot.turnedBy })
  memory.last = framing.inside ? undefined : viewOf(framing, steady)
  return framing
}

// Where a framing sees the craft from (in the craft's own frame: what the picture shows of it) and
// how big.
function viewOf(framing: Framing, c: ShotContext): ShotView {
  const middle = aim(c)
  const off = framing.eyeKm.map((v, k) => v - middle[k]) as Vec3
  const distanceKm = Math.hypot(...off) || 1e-9
  // Back through the craft's turn and its model's place in its frame (rotations: transposed).
  const back = (m: ArrayLike<number>, v: Vec3) => [0, 1, 2].map((k) => m[k * 4] * v[0] + m[k * 4 + 1] * v[1] + m[k * 4 + 2] * v[2]) as Vec3
  const inFrame = back(c.turn, off.map((v) => v / distanceKm) as Vec3)
  const view = c.model ? unitOf(back(c.model, inFrame)) : inFrame
  return { view, share: c.size / 1000 / (2 * distanceKm * Math.tan(framing.fov / 2)) }
}

// A camera low beside a craft near the Moon (just lifted off, touching down) stands a few metres
// over the ground at least: lifted straight up where the shot would put it under it.
const CLEARANCE_M = 3
function aboveGround(framing: Framing, scene: Apollo11Scene, groundAt: ShotContext['groundAt']): Framing {
  const moon = scene.moonKm()
  const site = scene.siteNowKm()
  if (!site) return framing
  const fromMoon = framing.eyeKm.map((v, k) => v - moon[k])
  const radius = Math.hypot(...fromMoon)
  const siteRadius = Math.hypot(...site.map((v, k) => v - moon[k]))
  const ground = (siteGround(framing.eyeKm, site, scene, groundAt) + CLEARANCE_M) / 1000
  const lift = siteRadius + ground - radius
  if (lift <= 0) return framing
  return { ...framing, eyeKm: framing.eyeKm.map((v, k) => v + (fromMoon[k] / radius) * lift) as Vec3 }
}

// The ground's height (m over the site's level) under a point near the site; the site's level
// farther off.
function siteGround(pointKm: Vec3, siteKm: Vec3, scene: Apollo11Scene, groundAt: ShotContext['groundAt']): number {
  if (!groundAt) return 0
  const up = scene.moonUpAt(siteKm)
  const east = unitOf(crossOf([0, 0, 1], up))
  const north = crossOf(up, east)
  const off = pointKm.map((v, k) => (v - siteKm[k]) * 1000)
  const dot = (a: Vec3) => off[0] * a[0] + off[1] * a[1] + off[2] * a[2]
  return groundAt(dot(east), dot(north)) ?? 0
}

const crossOf = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unitOf = (v: Vec3): Vec3 => {
  const length = Math.hypot(...v) || 1
  return [v[0] / length, v[1] / length, v[2] / length]
}

// What a shot keeps from its start: the directions, its side, and whether it goes round with the
// orbit - in an orbit station, low over the body, and moving (not nearly at rest, touching down).
function rememberShot(running: { key: string; shot: { spec: ShotSpec } }, context: ShotContext, orbitStation: boolean): ShotMemory {
  const follows = orbitStation && Math.hypot(...context.velocity) > 0.05 && inOrbitAt(context)
  const shadows = [{ centreKm: context.earthKm, radiusKm: 6378 }, { centreKm: context.moonKm, radiusKm: 1737.4 }]
  const inShadow = running.shot.spec.kind !== 'ground' && sunlit(context.subjectKm, shadows, context.toSun) < 0.5
  return { key: running.key, velocity: context.velocity, up: context.up, flipped: flipShot(running.shot.spec, context), sun: sunInFrameOf(context), follows, inShadow }
}

// In a body's shadow a far shot or a long lens would show a dim craft against a dark blur: the
// camera comes in close instead (the craft gets a little more fill there, see the renderer) - framed
// and moving round as the shot was meant to.
function inTheDark(spec: ShotSpec, size: number): ShotSpec {
  const unreadable = spec.kind === 'body' || spec.kind === 'hull' || spec.lens === 'tele' || spec.lens === 'longTele'
  if (!unreadable) return spec
  // Near enough to read, far enough to see all of it (the stack is 35 m long, Columbia 11).
  const close: Extract<ShotSpec, { kind: 'orbit' }> = { kind: 'orbit', lens: 'normal', distance: Math.max(45, size * 3.5), azimuth: 60, elevation: 15, compose: [-0.25, 0.1] }
  return spec.kind === 'orbit' ? { ...spec, ...close, azimuth: spec.azimuth, elevation: spec.elevation, compose: spec.compose ?? close.compose, to: spec.to && { ...spec.to, distance: undefined } } : close
}

// A look from one craft at the other is a shot only while the other is near: kilometres off it is
// lost in the picture.
const WATCH_KM = 2
function watchable(spec: ShotSpec, context: ShotContext): ShotSpec {
  if (spec.kind !== 'watch' || !context.otherKm) return spec
  const apart = Math.hypot(...context.otherKm.map((v, k) => v - context.subjectKm[k]))
  return apart < WATCH_KM ? spec : { kind: 'orbit', lens: 'normal', distance: 60, azimuth: 120, elevation: 15, compose: [0.25, 0.1] }
}

const ORBIT_KM = 3000
// Whether the shot's craft is in orbit (low over its body).
function inOrbitAt(context: ShotContext): boolean {
  const earth = Math.hypot(...context.earthKm.map((v, k) => v - context.subjectKm[k])) - 6378
  const moon = Math.hypot(...context.moonKm.map((v, k) => v - context.subjectKm[k])) - 1737.4
  return Math.min(earth, moon) < ORBIT_KM
}

// Eagle docked is drawn on Columbia's nose, in Columbia's frame: filmed as the pair they make.
function dockedEagle(subject: Craft, get: number): boolean {
  return subject === 'eagle' && !craftAt(get).eagle
}

function shotContext(scene: Apollo11Scene, { subject, pair }: { subject: Craft; pair: boolean }, seconds: number): ShotContext | null {
  const cast = craftAt(scene.get)
  const turns = craftTurns(scene, cast)
  const shown: Craft = pair ? 'columbia' : subject
  const [subjectKm, motion] = [craftPlaceKm(scene, cast, turns, shown), scene.motion(subject)]
  return subjectKm && motion ? { seconds, ...placed(scene, { cast, turns, shown, subject }, subjectKm), velocity: motion.velocity, up: motion.up } : null
}

// The rest of a shot's context: the craft's turn, model and size, the bodies and the other craft.
function placed(scene: Apollo11Scene, { cast, turns, shown, subject }: { cast: CraftCast; turns: ReturnType<typeof craftTurns>; shown: Craft; subject: Craft }, subjectKm: Vec3): Omit<ShotContext, 'seconds' | 'velocity' | 'up'> {
  const other: Craft = subject === 'eagle' ? 'columbia' : 'eagle'
  const siteKm = scene.siteKm()
  return {
    subjectKm,
    turn: turns[shown] ?? turns.columbia!,
    model: ownModel(cast, shown),
    ...sizeOf(scene, shown),
    earthKm: scene.earthKm(),
    moonKm: scene.moonKm(),
    toSun: scene.toSun,
    otherKm: craftPlaceKm(scene, cast, turns, other),
    otherTurn: turns[other],
    // Before the landing the ground camera stands at the site itself (where Eagle will land).
    siteKm: siteKm ?? scene.siteNowKm(),
    siteUp: siteKm ? scene.moonUpAt(siteKm) : scene.moonUpAt(subjectKm),
    ...(scene.get < ORBIT_INSERTION ? padSite(scene) : {}),
  }
}

// On the climb a ground camera stands round pad 39A (at its sea level): its place, up and east.
function padSite(scene: Apollo11Scene): Pick<ShotContext, 'siteKm' | 'siteUp' | 'siteEast'> {
  const frame = padFrame(scene.get)
  const earth = scene.earthKm()
  return { siteKm: [0, 1, 2].map((k) => earth[k] + frame.place[k]) as Vec3, siteUp: frame.up, siteEast: frame.east }
}

// The subject's own model in its frame (actorMatrix): the CSM among Columbia's actors, Eagle's pose.
function ownModel(cast: CraftCast, subject: Craft): mat4 | undefined {
  const actor = subject === 'columbia' ? cast.columbia.find((a) => a.model === 'csm') : cast.eagle?.pose
  return actor ? actorMatrix(actor) : undefined
}
