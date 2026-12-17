import type { Vec3 } from '../../math/tuples'
import type { AscentMoment } from './launchAscent'
import { FLIGHT_AZIMUTH, PAD_AZIMUTH, type PadFrame } from './launchSite'

// Which way the Saturn V pointed on the climb: its axis pitched over from straight up toward the
// flight's way (the trajectory's pitch: launchAscent.ts), and its side - the tower's side, north on
// the pad - turned by the roll program from 13.2 s to 31.1 s, from the pad's 90 degrees to the
// flight azimuth (the launch vehicle report's times), eased.

const ROLL = { from: 13.2, to: 31.1 }
const DEG = Math.PI / 180

const blend = (t: number) => t * t * (3 - 2 * t)

export function launchAttitude(frame: PadFrame, ascent: AscentMoment, get: number): { axis: Vec3; front: Vec3 } {
  const turned = blend(Math.min(1, Math.max(0, (get - ROLL.from) / (ROLL.to - ROLL.from)))) * (PAD_AZIMUTH - FLIGHT_AZIMUTH) * DEG
  // North turned toward the west as the heading comes round from east toward north-east.
  const front = [0, 1, 2].map((k) => frame.north[k] * Math.cos(turned) - frame.east[k] * Math.sin(turned)) as Vec3
  // The flight's way at the pad's azimuth until the roll: there it pitches over (it does not before).
  const heading = (PAD_AZIMUTH - (PAD_AZIMUTH - FLIGHT_AZIMUTH) * blend(Math.min(1, Math.max(0, (get - ROLL.from) / (ROLL.to - ROLL.from))))) * DEG
  const way = [0, 1, 2].map((k) => frame.north[k] * Math.cos(heading) + frame.east[k] * Math.sin(heading))
  const axis = [0, 1, 2].map((k) => frame.up[k] * Math.cos(ascent.pitch) + way[k] * Math.sin(ascent.pitch)) as Vec3
  return { axis, front }
}
