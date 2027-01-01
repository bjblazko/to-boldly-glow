import { mat4, vec3 } from 'gl-matrix'
import { CARRY_AT, ITEM_MOTION, itemState, PART_OF, type ItemPart } from './evaItemMotion'
import type { EvaItem } from './evaTimeline'

// The moonwalk's things as they move (evaItemMotion.ts): each part's fold in the things' model
// (modelHinge.ts's rows) - carried in front of its carrier, set down, pushed into the ground,
// unfolding - from where the model has it standing (`frame`: its foot's place on the ground).

// How a part opens: the flag's cloth and crossbar drawn out from the staff, the foil unrolled down
// from the collector's top, the panels out from the seismometer's sides (scaled, from nearly shut).
const OPENS: Partial<Record<ItemPart, (open: number) => mat4>> = {
  flagCloth: (open) => mat4.fromScaling(mat4.create(), [0.04 + 0.96 * open, 1, 1]),
  swcFoil: (open) => about(1.46, mat4.fromScaling(mat4.create(), [1, 0.03 + 0.97 * open, 1])),
  psepPanels: (open) => mat4.fromScaling(mat4.create(), [0.2 + 0.8 * open, 1, 1]),
}

function about(height: number, m: mat4): mat4 {
  const out = mat4.fromTranslation(mat4.create(), [0, height, 0])
  mat4.multiply(out, out, m)
  return mat4.translate(out, out, [0, -height, 0])
}

export interface ItemPlaces {
  // Each part's foot, as the model has it (the ground's frame).
  frame: (part: ItemPart) => mat4
  // A crew member's place on the ground (the ground's frame), or null off it.
  crewPlace: (crew: 'armstrong' | 'aldrin', get: number) => mat4 | null
}

// Whether each part is out, and its fold.
export function itemPoses(parts: readonly string[], get: number, places: ItemPlaces): { visibility: number[]; folds: Float32Array[] } {
  const poses = parts.map((id) => partPose(id as ItemPart, get, places))
  return { visibility: poses.map((pose) => (pose ? 1 : 0)), folds: poses.map((pose) => rows(pose ?? mat4.create())) }
}

// How a part is folded from where the model has it standing.
function partPose(part: ItemPart, get: number, places: ItemPlaces): mat4 | null {
  const placed = itemPart(part, get, places)
  return placed && mat4.multiply(placed, placed, mat4.invert(mat4.create(), places.frame(part)) ?? mat4.create())
}

// A part's own frame (its foot at the origin) in the ground's, or null while it is not out.
export function itemPart(part: ItemPart, get: number, places: ItemPlaces): mat4 | null {
  const item: EvaItem = PART_OF[part]
  const state = itemState(item, get)
  if (!state) return null
  const local = mat4.fromTranslation(mat4.create(), [0, state.raised, 0])
  const opens = OPENS[part]
  if (opens) mat4.multiply(local, local, opens(state.open))
  const frame = places.frame(part)
  const standing = mat4.multiply(mat4.create(), frame, local)
  const carrier = state.held > 0 ? places.crewPlace(ITEM_MOTION[item].carrier, get) : null
  if (!carrier) return standing
  // Carried: the same thing, turned as it will stand, only moved to the carrier's hands - set
  // down, it is lowered and let go of where he stands, no turn between.
  const hands = vec3.transformMat4(vec3.create(), CARRY_AT[item], carrier)
  const foot = vec3.transformMat4(vec3.create(), [0, 0, 0], frame)
  const away = vec3.scale(vec3.create(), vec3.subtract(vec3.create(), hands, foot), state.held)
  return mat4.multiply(mat4.create(), mat4.fromTranslation(mat4.create(), away), standing)
}

function rows(m: mat4): Float32Array {
  return Float32Array.of(m[0], m[4], m[8], m[12], m[1], m[5], m[9], m[13], m[2], m[6], m[10], m[14])
}
