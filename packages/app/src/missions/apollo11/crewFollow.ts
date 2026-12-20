import type { Vec3 } from '../../math/tuples'
import { crewAt, PAD, type Crew } from './evaTimeline'

// Where a ground camera following one of the moonwalkers looks (shots.ts): at him, `height` metres
// over his feet (m east, north and up of the site's middle, up over the ground there) - on the
// ground, on the footpad or on Eagle's ladder (its rungs' line down the front leg, facing west).
const LADDER = { east: -4.18, slope: 0.53 }

export function crewPoint(crew: Crew, get: number, height: number): Vec3 | null {
  const state = crewAt(crew, get)
  if (!state) return null
  if ('east' in state) return [state.east, state.north, height]
  if ('pad' in state) return [PAD[0], PAD[1], height + 0.2]
  return [LADDER.east + LADDER.slope * (state.ladder - 1), 0, state.ladder + height]
}
