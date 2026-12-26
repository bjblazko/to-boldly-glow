import { mat4, vec3 } from 'gl-matrix'
import { glance, handheld, leaning } from './cabinMoves'
import type { Vec3 } from '../../math/tuples'
import type { Framing } from './chaseShot'
import { composeFraming, inVisible, keptWhole, WHOLE_PICTURE, type Visible } from './composition'
import { crewPoint } from './crewFollow'
import type { Crew } from './evaTimeline'

// The tour's shots: what a camera does for a few seconds. Lenses as on 35 mm film (vertical field
// of view 2 atan(12 / f)). Kinds:
// - orbit: a camera beside the craft in its orbit's frame (along its way, up, aside) - standing
//   still there (a fixed camera: the craft hangs in the picture) or drifting slowly round it;
// - body: far off, a long lens or a wide one, the craft small, Earth, the Moon or the Sun behind it;
// - hull: a wide lens right against the hull, the hull itself in the foreground;
// - detail: a close-up of a part (an engine bell, the docking probe, a footpad);
//   (their points, as a cabin shot's, on the subject's own model where it sits in its frame);
// - ground: a camera standing on the ground: on the Moon near Tranquility Base, or round pad 39A;
// - watch: from one craft at the other (the rendezvous, the undocking);
// - cabin: inside, where the crew were - at the controls, out of a window.

export const LENSES = { ultraWide: 14, wide: 24, normal: 50, tele: 200, longTele: 800 } as const
export type Lens = keyof typeof LENSES

export function lensFov(lens: Lens): number {
  return 2 * Math.atan(12 / LENSES[lens])
}

// compose: where the subject sits in the picture (composition.ts's screen point: -1..1 across and
// up), the middle where not given.
type Composed = { compose?: [number, number] }
// to: where an orbit shot's camera has moved by the shot's end (eased): a push-in, an arc.
type Moving = { to?: { distance?: number; azimuth?: number; elevation?: number } }

export type ShotSpec =
  // `sunAngle`: placed by the Sun instead (degrees round from it, across the orbit's plane: about 100
  // the light from the side, about 150 against it), `azimuth` and a move's then counted from there.
  | ({ kind: 'orbit'; lens: Lens; distance: number; azimuth: number; elevation: number; drift?: number; sunAngle?: number } & Composed & Moving)
  // aside: where the body sits, a share of half the picture's height off the middle (0.5 if not given).
  // `approach`: moving in over the shot to beside the craft (m off it, elevation and angle round from
  // the Sun as an orbit shot's), on one lens - a move, not a zoom.
  | { kind: 'body'; lens: Lens; body: 'earth' | 'moon' | 'sun'; share: number; aside?: number; approach?: { distance: number; elevation: number; sunAngle: number } }
  // to: where the eye and the point looked at have moved by the shot's end, slowly (eased).
  | { kind: 'hull'; lens: Lens; eye: Vec3; look: Vec3; to?: { eye: Vec3; look: Vec3 } }
  | ({ kind: 'detail'; lens: Lens; point: Vec3; distance: number; azimuth: number; elevation: number } & Composed)
  // look: the point it looks at (m east, north and over the ground there), the craft where not given;
  // share: the lens zoomed to keep the craft that share of the picture's height as it comes and
  // goes (a tracking camera's), between the widest and the longest lens.
  // follow: looking at one of the moonwalkers instead, `height` over his feet (crewFollow.ts), as he
  // goes; move: where the camera has gone by the shot's end (east, north, height), eased - a dolly.
  | ({ kind: 'ground'; lens: Lens; east: number; north: number; height: number; look?: Vec3; share?: number; follow?: { crew: Crew; height: number }; move?: Vec3 } & Composed)
  | ({ kind: 'watch'; lens: Lens; from: Vec3 } & Composed)
  // eye and look: points of the subject's model (m), in its cockpit; up: the crew's up there (its
  // model's +Y where not given: standing in Eagle - lying in Columbia it is toward their heads);
  // glance: points looked at in turn after `look`, over the shot (out of the window and about).
  // Always held by hand (cabinMoves.ts); `lean`: where the eye moves to as it turns from `look` to
  // the first of them (closer to the window).
  | { kind: 'cabin'; lens: Lens; eye: Vec3; look: Vec3; up?: Vec3; glance?: Vec3[]; lean?: Vec3 }

// What a shot needs to know at a moment (km relative to the scene's origin).
export interface ShotContext {
  // Tour seconds into the shot (mission seconds for one pinned to mission time), and its length so.
  seconds: number
  length?: number
  // Tour seconds into the station (a hand-held camera's sway follows them).
  tourSeconds?: number
  // The mission time (GET, s): where a followed moonwalker is.
  get?: number
  // The picture's width over its height.
  aspect?: number
  subjectKm: Vec3
  // The subject's attitude: its model frame to the scene's (rotation).
  turn: mat4
  velocity: Vec3
  up: Vec3
  // The subject's size (m): what a share of the picture is measured by; and its middle (m, model
  // frame) - what the camera aims at.
  size: number
  centre: Vec3
  earthKm: Vec3
  moonKm: Vec3
  toSun: Vec3
  // The other craft (the watching one, for a watch shot), the landing site and its up, if any.
  otherKm: Vec3 | null
  otherTurn: mat4 | null
  siteKm: Vec3 | null
  siteUp: Vec3 | null
  // East at the site (where not given: across the ecliptic's pole - the Moon's site).
  siteEast?: Vec3
  // The ground's height (m over the site's level) a way east and north of the site, if known.
  groundAt?: (east: number, north: number) => number | null
  // A camera beside the craft on the other side from its azimuth (decided once, at the cut).
  flipped?: boolean
  // Degrees the camera is turned round the craft at the cut, apart from the last shot (cutAngle.ts).
  turnedBy?: number
  // Where the Sun stood at the cut, in the craft's orbit frame (sunInFrameOf): a camera placed by
  // the Sun stays where it put it, going round with the orbit, the light then sweeping over the
  // craft - rather than the camera circling it with the Sun.
  sunAtCut?: Vec3
  // The part of the picture left free by the tour's panel and bar (composition.ts); all of it if
  // absent (the interface hidden).
  visible?: Visible
  // Where the subject's own model sits in its frame (the CSM in Columbia's while it turns round for
  // Eagle, say): what a cabin shot's points are measured in.
  model?: mat4
}

const DEG = Math.PI / 180
const unit = (v: ArrayLike<number>): Vec3 => {
  const length = Math.hypot(v[0], v[1], v[2]) || 1
  return [v[0] / length, v[1] / length, v[2] / length]
}
const add = (a: Vec3, b: Vec3, scale = 1): Vec3 => [a[0] + b[0] * scale, a[1] + b[1] * scale, a[2] + b[2] * scale]
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]

// A direction in the craft's orbit frame: azimuth from straight behind (degrees, toward its side),
// elevation above its way (degrees).
function orbitDirection(c: ShotContext, azimuth: number, elevation: number): Vec3 {
  const forward = unit(c.velocity)
  const side = unit(cross(forward, c.up))
  const up = unit(cross(side, forward))
  const [a, e] = [azimuth * DEG, elevation * DEG]
  return unit([0, 1, 2].map((k) => (-forward[k] * Math.cos(a) + side[k] * Math.sin(a)) * Math.cos(e) + up[k] * Math.sin(e)))
}

// A point of the subject's model (m) in the scene (km from the origin).
function modelPoint(c: ShotContext, point: Vec3, turn = c.turn, at = c.subjectKm): Vec3 {
  const turned = vec3.transformMat4(vec3.create(), point, turn)
  return add(at, [turned[0], turned[1], turned[2]], 1 / 1000)
}

const at = (eyeKm: Vec3, lookKm: Vec3, up: Vec3, lens: Lens): Framing => ({ eyeKm, lookKm, up, fov: lensFov(lens) })
// The subject's middle, what a shot aims at (km).
export const aim = (c: ShotContext): Vec3 => modelPoint(c, c.centre)

// A camera beside the craft sees it lit from the side, a little from behind - not from its dark
// side: of the shot's azimuth and the one opposite, the one whose view has the Sun nearer to 60
// degrees off it. Decided once when the shot starts (flipShot), kept while it runs: decided every
// frame it would jump from side to side where the two are about as good.
// The cosine of the angle between the camera and the Sun, seen from the craft, a side shot aims
// for (about 95 degrees), and the one past which it looks mostly at the dark side (about 110).
const SIDE_LIT = -0.1
const DARK_SIDE = -0.35
export function flipShot(spec: ShotSpec, c: ShotContext): boolean {
  // Round the pad the cameras stand where real ones did (no ocean to stand in east of it), and the
  // sky lights the rocket's shadowed side.
  if (spec.kind === 'ground') return !c.siteEast && groundFlip(spec, c)
  if ((spec.kind !== 'orbit' && spec.kind !== 'detail') || (spec.kind === 'orbit' && spec.sunAngle !== undefined)) return false
  const [a, b] = [orbitDirection(c, spec.azimuth, spec.elevation), orbitDirection(c, spec.azimuth + 180, spec.elevation)]
  // Shot as a film (2026-12-13): the side whose view has the light raking across the hull (60
  // degrees, lit from the camera's side, left it flat) - but never one looking mostly at its dark
  // side while the other does not.
  const toward = (d: Vec3) => d[0] * c.toSun[0] + d[1] * c.toSun[1] + d[2] * c.toSun[2]
  const off = (d: Vec3) => Math.abs(toward(d) - SIDE_LIT) + (toward(d) < DARK_SIDE ? 2 : 0)
  return off(b) < off(a)
}

// A camera on the ground stands on the Sun's side of the craft too (the east and north it was asked
// for turned round otherwise): from the far side it looks into the light, at a black silhouette.
function groundFlip(spec: Extract<ShotSpec, { kind: 'ground' }>, c: ShotContext): boolean {
  // A camera set to look at something placed stands where it was put.
  if (!c.siteUp || spec.look || spec.follow) return false
  const east = siteEastOf(c, c.siteUp)
  const north = unit(cross(c.siteUp, east))
  const toward = [0, 1, 2].map((k) => east[k] * spec.east + north[k] * spec.north)
  return toward[0] * c.toSun[0] + toward[1] * c.toSun[1] + toward[2] * c.toSun[2] < 0
}

// A point on the ground's site (m east, north and up of its middle), in the scene (km).
function onSite(c: ShotContext, de: number, dn: number, up: number): Vec3 {
  const east = siteEastOf(c, c.siteUp!)
  const north = unit(cross(c.siteUp!, east))
  return add(add(add(c.siteKm!, east, de / 1000), north, dn / 1000), c.siteUp!, up / 1000)
}

// Where a ground camera stands at this point of its shot (m east, north and over the ground).
function dolly(spec: Extract<ShotSpec, { kind: 'ground' }>, c: ShotContext): Vec3 {
  const start: Vec3 = [spec.east, spec.north, spec.height]
  if (!spec.move) return start
  const p = progress(c)
  return [0, 1, 2].map((k) => start[k] + (spec.move![k] - start[k]) * p) as Vec3
}

// What a ground camera looks at, if not the craft: a moonwalker it follows, or its point.
function groundLook(spec: Extract<ShotSpec, { kind: 'ground' }>, c: ShotContext): Vec3 | null {
  const point = spec.follow && c.get !== undefined ? crewPoint(spec.follow.crew, c.get, spec.follow.height) : spec.look
  if (!point || !c.siteKm || !c.siteUp) return null
  return onSite(c, point[0], point[1], point[2] + (c.groundAt?.(point[0], point[1]) ?? 0))
}

// East at the ground camera's site: given (the pad), or across the ecliptic's pole (the Moon's).
function siteEastOf(c: ShotContext, up: Vec3): Vec3 {
  return c.siteEast ?? unit(cross([0, 0, 1], up))
}

// The ground's highest point round a camera's place (a few metres): it stands clear of a bump or a
// rock's edge there.
function groundUnder(c: ShotContext, east: number, north: number): number {
  const around = [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3], [2, 2], [-2, 2], [2, -2], [-2, -2]]
  return Math.max(...around.map(([e, n]) => c.groundAt?.(east + e, north + n) ?? 0))
}

// A point of the subject's own model in its craft's frame.
function inModel(c: ShotContext, point: Vec3): Vec3 {
  if (!c.model) return point
  const p = vec3.transformMat4(vec3.create(), point, c.model)
  return [p[0], p[1], p[2]]
}

// The crew's up in the cabin (a direction of its model): their view, not the orbit's.
function cabinUp(c: ShotContext, crewUp: Vec3): Vec3 {
  const [o, y] = [inModel(c, [0, 0, 0]), inModel(c, crewUp)]
  const up = vec3.transformMat4(vec3.create(), [y[0] - o[0], y[1] - o[1], y[2] - o[2]], c.turn)
  return unit([up[0], up[1], up[2]])
}

// The craft's orbit frame: ahead, its side, and up out of the orbit's plane.
function orbitFrame(c: ShotContext): [Vec3, Vec3, Vec3] {
  const forward = unit(c.velocity)
  const side = unit(cross(forward, c.up))
  return [forward, side, unit(cross(side, forward))]
}

// The Sun's direction in the orbit frame (ahead, side, up), and back.
function inOrbitFrame(c: ShotContext, v: Vec3): Vec3 {
  return orbitFrame(c).map((axis) => axis[0] * v[0] + axis[1] * v[1] + axis[2] * v[2]) as Vec3
}
export const sunInFrameOf = (c: ShotContext): Vec3 => inOrbitFrame(c, c.toSun)
const fromFrame = (c: ShotContext, local: Vec3): Vec3 => {
  const [f, s, u] = orbitFrame(c)
  return unit([0, 1, 2].map((k) => f[k] * local[0] + s[k] * local[1] + u[k] * local[2]))
}

// Where the Sun stands round the craft, as an azimuth of orbitDirection's (degrees).
export function sunAzimuthOf(c: ShotContext): number {
  const forward = unit(c.velocity)
  const side = unit(cross(forward, c.up))
  const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  return Math.atan2(dot(c.toSun, side), -dot(c.toSun, forward)) / DEG
}

// Whether the Sun stands above the craft's orbit's plane (the side its up points to).
export function sunAboveOf(c: ShotContext): boolean {
  const forward = unit(c.velocity)
  const up = unit(cross(unit(cross(forward, c.up)), forward))
  return c.toSun[0] * up[0] + c.toSun[1] * up[1] + c.toSun[2] * up[2] >= 0
}

// A camera placed by the Sun: its angle to the Sun kept in space (with the Sun far out of the
// orbit's plane - the burn out of Earth orbit - an angle across the plane alone left the light
// coming from the camera's side, flat), in the direction nearest the one asked for: round from the
// Sun across the orbit's plane, over or under it on the Sun's side.
function sunPlaced(c: ShotContext, spec: Extract<ShotSpec, { kind: 'orbit' }>, turned: number, elevation: number): Vec3 {
  const sun = c.sunAtCut ? fromFrame(c, c.sunAtCut) : c.toSun
  const lit = { ...c, toSun: sun }
  const wanted = orbitDirection(lit, sunAzimuthOf(lit) + spec.sunAngle! + turned - spec.azimuth, sunAboveOf(lit) ? elevation : -elevation)
  const along = wanted[0] * sun[0] + wanted[1] * sun[1] + wanted[2] * sun[2]
  const across = unit([0, 1, 2].map((k) => wanted[k] - sun[k] * along))
  const angle = (spec.sunAngle! + turned - spec.azimuth) * DEG
  return unit([0, 1, 2].map((k) => sun[k] * Math.cos(angle) + across[k] * Math.abs(Math.sin(angle))))
}

function litDirection(c: ShotContext, azimuth: number, elevation: number): Vec3 {
  return orbitDirection(c, azimuth + (c.flipped ? 180 : 0), elevation)
}

// Inside, held by hand: looking round its points over the shot, swaying a little (cabinMoves.ts) -
// as many of them as it has time for, a turn and a rest at least this long each (s): more in a
// short take swing the head round hastily.
const LOOK_SECONDS = 4.5
function cabinFraming(spec: Extract<ShotSpec, { kind: 'cabin' }>, c: ShotContext): Framing {
  const p = c.length ? Math.min(1, Math.max(0, c.seconds / c.length)) : 0
  const looks = [spec.look, ...(spec.glance ?? []).slice(0, c.length ? Math.max(1, Math.floor(c.length / LOOK_SECONDS)) : undefined)]
  const leant = spec.lean ? leaning(looks.length, p) : 0
  const from = [0, 1, 2].map((k) => spec.eye[k] + ((spec.lean?.[k] ?? spec.eye[k]) - spec.eye[k]) * leant) as Vec3
  const ahead = glance(from, looks, p)
  const crewUp = spec.up ?? [0, 1, 0]
  const right = unit(cross(ahead, crewUp))
  const up = cross(right, ahead)
  const sway = handheld(c.tourSeconds ?? c.seconds)
  const [yaw, pitch, roll] = [sway.yaw * DEG, sway.pitch * DEG, sway.roll * DEG]
  const look = unit([0, 1, 2].map((k) => ahead[k] + right[k] * Math.tan(yaw) + up[k] * Math.tan(pitch)))
  const eye = [0, 1, 2].map((k) => from[k] + right[k] * sway.shift[0] + up[k] * sway.shift[1] - ahead[k] * sway.shift[2]) as Vec3
  const swayedUp = unit([0, 1, 2].map((k) => up[k] * Math.cos(roll) + right[k] * Math.sin(roll)))
  const target = [0, 1, 2].map((k) => eye[k] + look[k]) as Vec3
  return { ...at(modelPoint(c, inModel(c, eye)), modelPoint(c, inModel(c, target)), cabinUp(c, swayedUp), spec.lens), inside: true }
}

const lerp = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]

// How far into its move the shot is (0 to 1, eased in and out).
function progress(c: ShotContext): number {
  const t = c.length ? Math.min(1, Math.max(0, c.seconds / c.length)) : 0
  return t * t * (3 - 2 * t)
}

function moved(spec: Extract<ShotSpec, { kind: 'orbit' }>, c: ShotContext): { distance: number; azimuth: number; elevation: number } {
  const p = progress(c)
  const lerp = (from: number, to: number | undefined) => from + ((to ?? from) - from) * p
  return { distance: lerp(spec.distance, spec.to?.distance), azimuth: lerp(spec.azimuth, spec.to?.azimuth), elevation: lerp(spec.elevation, spec.to?.elevation) }
}

// The field of view that keeps the subject `share` of the picture's height from `eyeKm`.
function zoomed(c: ShotContext, eyeKm: Vec3, lookKm: Vec3, share: number): number {
  const distanceKm = Math.hypot(lookKm[0] - eyeKm[0], lookKm[1] - eyeKm[1], lookKm[2] - eyeKm[2])
  const fov = 2 * Math.atan(c.size / 1000 / (2 * share * distanceKm))
  return Math.min(lensFov('ultraWide'), Math.max(lensFov('longTele'), fov))
}

type BodySpec = Extract<ShotSpec, { kind: 'body' }>

// The body behind the craft: the craft `share` of the picture's height, the camera that far off on
// the far side from the body.
function behindTheCraft(spec: BodySpec, c: ShotContext): Framing {
  const middle = aim(c)
  const target = spec.body === 'sun' ? add(middle, c.toSun, 1e6) : spec.body === 'earth' ? c.earthKm : c.moonKm
  // The craft `share` of the picture's height: that far off, on the far side from the body, the
  // body `aside` (a share of half the picture's height) off the middle - toward the Sun's side, so
  // the craft shows lit rather than black against it.
  const fov = lensFov(spec.lens)
  const distance = c.size / (spec.share * 2 * Math.tan(fov / 2))
  const toBody = unit([target[0] - middle[0], target[1] - middle[1], target[2] - middle[2]])
  const sunward = [0, 1, 2].map((k) => c.toSun[k] - toBody[k] * (c.toSun[0] * toBody[0] + c.toSun[1] * toBody[1] + c.toSun[2] * toBody[2]))
  const side = Math.hypot(sunward[0], sunward[1], sunward[2]) > 1e-3 ? unit(sunward) : unit(cross(toBody, c.up))
  const aside = (spec.aside ?? 0.5) * (fov / 2)
  const back = unit([0, 1, 2].map((k) => -toBody[k] * Math.cos(aside) + side[k] * Math.sin(aside)))
  return at(add(middle, back, distance / 1000), middle, c.up, spec.lens)
}

// Moving in from there to beside the craft (spec.approach): the eye's direction turning round
// smoothly, its distance shrinking evenly in proportion - slowing as it nears, as a camera flying in
// does - on the same lens throughout.
function approached(spec: BodySpec, c: ShotContext): Framing {
  const to = spec.approach!
  const [from, end] = [behindTheCraft(spec, c), FRAMINGS.orbit({ kind: 'orbit', lens: spec.lens, distance: to.distance, azimuth: 0, elevation: to.elevation, sunAngle: to.sunAngle }, c)]
  const middle = aim(c)
  const off = (f: Framing) => [0, 1, 2].map((k) => f.eyeKm[k] - middle[k]) as Vec3
  const [a, b] = [off(from), off(end)]
  const p = progress(c)
  const direction = unit([0, 1, 2].map((k) => (a[k] / Math.hypot(...a)) * (1 - p) + (b[k] / Math.hypot(...b)) * p))
  const distance = Math.hypot(...a) * (Math.hypot(...b) / Math.hypot(...a)) ** p
  return at(add(middle, direction, distance), middle, c.up, spec.lens)
}

const FRAMINGS: { [K in ShotSpec['kind']]: (spec: Extract<ShotSpec, { kind: K }>, c: ShotContext) => Framing } = {
  orbit: (spec, c) => {
    const { distance, azimuth, elevation } = moved(spec, c)
    const turned = azimuth + (spec.drift ?? 0) * c.seconds + (c.turnedBy ?? 0)
    const direction = spec.sunAngle === undefined ? litDirection(c, turned, elevation) : sunPlaced(c, spec, turned, elevation)
    return at(add(aim(c), direction, distance / 1000), aim(c), c.up, spec.lens)
  },
  body: (spec, c) => (spec.approach ? approached(spec, c) : behindTheCraft(spec, c)),
  hull: (spec, c) => {
    const [eye, look] = spec.to ? [lerp(spec.eye, spec.to.eye, progress(c)), lerp(spec.look, spec.to.look, progress(c))] : [spec.eye, spec.look]
    return at(modelPoint(c, inModel(c, eye)), modelPoint(c, inModel(c, look)), c.up, spec.lens)
  },
  cabin: (spec, c) => cabinFraming(spec, c),
  detail: (spec, c) => {
    const point = modelPoint(c, inModel(c, spec.point))
    return at(add(point, litDirection(c, spec.azimuth + (c.turnedBy ?? 0), spec.elevation), spec.distance / 1000), point, c.up, spec.lens)
  },
  ground: (spec, c) => {
    if (!c.siteKm || !c.siteUp) return FRAMINGS.orbit({ kind: 'orbit', lens: spec.lens, distance: 60, azimuth: 30, elevation: 10 }, c)
    const sign = c.flipped ? -1 : 1
    const place = dolly(spec, c)
    const [e, n] = [place[0] * sign, place[1] * sign]
    const standing = place[2] + 0.6 + groundUnder(c, e, n)
    const eye = onSite(c, e, n, standing)
    const look = groundLook(spec, c) ?? aim(c)
    const framing = at(eye, look, c.siteUp, spec.lens)
    return spec.share ? { ...framing, fov: zoomed(c, eye, look, spec.share) } : framing
  },
  watch: (spec, c) => {
    if (!c.otherKm || !c.otherTurn) return FRAMINGS.orbit({ kind: 'orbit', lens: spec.lens, distance: 40, azimuth: 0, elevation: 15 }, c)
    return at(modelPoint(c, spec.from, c.otherTurn, c.otherKm), aim(c), c.up, spec.lens)
  },
}

export function frame(spec: ShotSpec, context: ShotContext): Framing {
  const framing = (FRAMINGS[spec.kind] as (spec: ShotSpec, c: ShotContext) => Framing)(spec, context)
  // Composed on what it shows: the subject, or a detail's part (a ground camera told where to look
  // looks there) - in the part of the picture left free; a craft seen whole kept whole in it.
  const compose = 'compose' in spec ? spec.compose : undefined
  if (!compose || (spec.kind === 'ground' && spec.look)) return framing
  const followed = spec.kind === 'ground' ? groundLook(spec, context) : null
  const shown = followed ?? (spec.kind === 'detail' ? modelPoint(context, inModel(context, spec.point)) : aim(context))
  return composed(framing, { shown, compose, whole: spec.kind === 'orbit' }, context)
}

// Turned so what it shows lands on its point of the part seen; a craft seen whole (beside it in
// orbit) first kept whole in that part.
function composed(framing: Framing, { shown, compose, whole }: { shown: Vec3; compose: [number, number]; whole: boolean }, context: ShotContext): Framing {
  const [aspect, visible] = [context.aspect ?? 16 / 9, context.visible ?? WHOLE_PICTURE]
  if (!whole) return composeFraming(framing, shown, inVisible(compose, visible), aspect)
  // Its half size, and a fifth more: from close by its near end looms larger than a sphere round it.
  const kept = keptWhole(framing, { subjectKm: shown, radiusM: context.size * 0.6 }, visible, aspect)
  return composeFraming(kept.framing, shown, inVisible(compose, visible, kept.extent), aspect)
}
