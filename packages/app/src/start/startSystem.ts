import { exploreLayout } from '../scene/exploreLayout'
import type { SceneLayout } from '../scene/sceneLayout'
import type { Ephemeris } from '../time/ephemeris'

// The solar system as the start screen shows it: from today on, but fast enough that one sees the
// planets move, close together and much too large. Nowhere else does the app do so by itself.

export const COMPACT = 1
// Mercury is once round in seven seconds, Earth in half a minute; the outer ones creep, as they do.
export const DAYS_A_SECOND = 12
// They turn at a pace of their own: at twelve days a second Earth would only flicker.
const SPIN_HOURS_A_SECOND = 2
const LARGER = 3.4
const SUN_LARGER = 3

export function startLayout(ephemeris: Ephemeris, seconds: number): SceneLayout {
  const { sun, planets } = exploreLayout(ephemeris, COMPACT, false)
  return {
    sun: { ...sun, radius: sun.radius * SUN_LARGER },
    planets: planets.map((planet) => ({
      ...planet,
      radius: planet.radius * LARGER,
      spinRadians: ((seconds * SPIN_HOURS_A_SECOND) / planet.definition.siderealRotationHours) * 2 * Math.PI,
    })),
    moons: [],
    alwaysShowBodyLabels: true,
  }
}

// Seen from far off through a long lens, the near side of the orbits is hardly larger than the far one:
// they stay clear of the title and the buttons.
export const START_FOV = (20 * Math.PI) / 180
// How far off the camera stands so that Neptune's orbit fits the picture's width; on a phone held
// upright it would shrink to dots, so there the outermost orbits run out of the picture.
const WIDEST_ORBIT = 206
const MARGIN = 1.12
const FARTHEST = 1500
const NEAREST = 720

export function startDistance(aspect: number): number {
  const halfWidth = Math.tan(START_FOV / 2) * aspect
  return Math.max(NEAREST, Math.min(FARTHEST, (WIDEST_ORBIT * MARGIN) / halfWidth))
}
