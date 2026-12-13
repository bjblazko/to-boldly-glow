import type { Vec3 } from '../../math/tuples'

// Light on a craft in space: the Sun, unless a body is in the way (craftPass.ts's sunlit), almost
// no fill - space has nothing to scatter light - and the light the nearest sunlit body throws back:
// as strong as its albedo times how big it looks times how much of its day side faces the craft,
// in its colour (Earth's blue-white, the Moon's grey).

export interface BodyLight {
  centreKm: Vec3
  radiusKm: number
  albedo: number
  color: Vec3
}

export const EARTH_LIGHT = { radiusKm: 6378, albedo: 0.3, color: [0.62, 0.76, 1] as Vec3 }
export const MOON_LIGHT = { radiusKm: 1737.4, albedo: 0.12, color: [1, 0.96, 0.9] as Vec3 }
// The shadowed side's floor: starlight and the camera's own exposure.
export const SPACE_FILL = 0.012

export interface Bounce {
  direction: Vec3
  strength: number
  color: Vec3
  cosRadius: number
}

export function bounceFrom(craftKm: Vec3, bodies: BodyLight[], toSun: Vec3): Bounce | null {
  let best: Bounce | null = null
  for (const body of bodies) {
    const d: Vec3 = [body.centreKm[0] - craftKm[0], body.centreKm[1] - craftKm[1], body.centreKm[2] - craftKm[2]]
    const distance = Math.hypot(...d)
    if (distance <= body.radiusKm) continue
    const direction: Vec3 = [d[0] / distance, d[1] / distance, d[2] / distance]
    // The day side seen from the craft: all of it with the Sun behind the craft, none with the
    // body between the craft and the Sun.
    const day = (1 - (direction[0] * toSun[0] + direction[1] * toSun[1] + direction[2] * toSun[2])) / 2
    const size = (body.radiusKm / distance) ** 2
    const strength = body.albedo * size * day * 1.6
    if (!best || strength > best.strength) best = { direction, strength, color: body.color, cosRadius: Math.sqrt(1 - Math.min(1, (body.radiusKm / distance) ** 2)) }
  }
  return best
}

// The tour is shot as a film (the owner's call, 2026-12-13): the light a body throws back, as
// strong as it is, fills the craft's shadow side until it looks flat - a sunlit Earth under a craft in
// low orbit throws back near half the Sun's light. Turned down, the shadow side stays dark and blue
// from below, and the Sun models the hull.
export const FILM_BOUNCE_SHARE = 0.4

export function filmBounce(bounce: Bounce | null): Bounce | null {
  return bounce && { ...bounce, strength: bounce.strength * FILM_BOUNCE_SHARE }
}

// The Sun's light on a craft, sunlit `sunlit` (0 to 1: in a body's shadow to in full Sun). In the
// shadow the film's cheat, day for night: a dim key from where the Sun is, so the hull keeps its
// shape and edges - a flat fill there left a grey cut-out (the burn out of Earth orbit began on the
// night side).
const SUN = 1.15
const NIGHT_KEY = 0.24
const NIGHT_FILL = 0.035

export function filmLight(sunlit: number): { sun: number; fill: number } {
  return { sun: SUN * sunlit + NIGHT_KEY * (1 - sunlit), fill: SPACE_FILL + (NIGHT_FILL - SPACE_FILL) * (1 - sunlit) }
}

// The film's key on a long craft (the stack, the CSM): with the Sun nearly along its length - the
// burn out of Earth orbit flies toward or away from it - the light only grazes the hull, an even
// grey from every side. Then the light it is shaded with is turned away from its length to
// KEY_FROM_AXIS degrees, from the Sun's end: the same light, cheated, as a film's key is - toward
// the side across the camera's view (`toCamera`, if given), so the line between light and shade runs
// down the craft in the picture, else toward the Sun's side.
export const KEY_FROM_AXIS = 65

type V = [number, number, number]
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const without = (v: V, axis: V): V => {
  const along = dot(v, axis)
  return [v[0] - axis[0] * along, v[1] - axis[1] * along, v[2] - axis[2] * along]
}

// A direction square to the axis: across the camera's view if there is one, on the Sun's side.
function keySide(sun: V, axis: V, toCamera?: V): V {
  const sunSide = without(sun, axis)
  const across: V | null = toCamera ? [axis[1] * toCamera[2] - axis[2] * toCamera[1], axis[2] * toCamera[0] - axis[0] * toCamera[2], axis[0] * toCamera[1] - axis[1] * toCamera[0]] : null
  if (across && Math.hypot(...across) > 1e-6) return dot(across, sunSide) < 0 ? [-across[0], -across[1], -across[2]] : across
  if (Math.hypot(...sunSide) > 1e-6) return sunSide
  return without(Math.abs(axis[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], axis)
}

export function keyLight(sun: Vec3, axis: Vec3, toCamera?: Vec3): Vec3 {
  const along = dot(sun, axis)
  const minimum = Math.cos((KEY_FROM_AXIS * Math.PI) / 180)
  if (Math.abs(along) <= minimum) return sun
  const side = keySide(sun, axis, toCamera)
  const length = Math.hypot(...side)
  const sine = Math.sqrt(1 - minimum * minimum)
  return [0, 1, 2].map((k) => axis[k] * Math.sign(along) * minimum + (side[k] / length) * sine) as Vec3
}
