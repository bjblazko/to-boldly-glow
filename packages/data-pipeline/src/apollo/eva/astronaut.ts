import type { MeshPrimitive } from '../../spacecraft/glbMesh'
import { latheMesh, mergePrimitives } from '../latheMesh'
import { ballMesh, boxMesh, capMesh, limbMesh, type Look, type Point } from './evaShapes'
import { evaLook } from './evaPalette'

// An astronaut on the Moon in the A7L suit, as simple solids: white suit, the backpack (PLSS) with
// the oxygen purge system on top, the control box on the chest, the helmet with its gold visor
// down. No patch, no insignia. One assembly per pose (the tour shows one at a time); the figure's
// own frame: y up, facing +Z, its feet on y = 0. Sizes APPROX, from photos (about 1.85 m to the top
// of the purge system).

export const POSES = ['stand', 'walk', 'climb', 'carry', 'salute'] as const
export type Pose = (typeof POSES)[number]

// A pose's joints: knees and ankles, elbows and hands, left (+x) and right (-x).
interface Joints {
  knees: [Point, Point]
  ankles: [Point, Point]
  elbows: [Point, Point]
  hands: [Point, Point]
}

const STAND: Joints = {
  knees: [[0.12, 0.52, 0.02], [-0.12, 0.52, 0.02]],
  ankles: [[0.12, 0.1, 0], [-0.12, 0.1, 0]],
  elbows: [[0.28, 1.12, 0.03], [-0.28, 1.12, 0.03]],
  hands: [[0.27, 0.86, 0.1], [-0.27, 0.86, 0.1]],
}

const JOINTS: Record<Pose, Joints> = {
  stand: STAND,
  // A long loping step, the arms a little forward.
  walk: { knees: [[0.12, 0.55, 0.16], [-0.12, 0.5, -0.06]], ankles: [[0.12, 0.14, 0.26], [-0.12, 0.12, -0.2]], elbows: [[0.28, 1.14, 0.1], [-0.28, 1.14, 0.08]], hands: [[0.26, 0.92, 0.25], [-0.26, 0.9, 0.2]] },
  // On the ladder, facing it: the hands up on its rails, one foot a rung higher.
  climb: { knees: [[0.12, 0.72, 0.24], STAND.knees[1]], ankles: [[0.12, 0.36, 0.2], STAND.ankles[1]], elbows: [[0.26, 1.38, 0.2], [-0.26, 1.38, 0.2]], hands: [[0.24, 1.6, 0.32], [-0.24, 1.6, 0.32]] },
  // Holding something before him at arm's length.
  carry: { ...STAND, elbows: [[0.27, 1.16, 0.16], [-0.27, 1.16, 0.16]], hands: [[0.2, 1.02, 0.38], [-0.2, 1.02, 0.38]] },
  // The right hand up at the helmet (Aldrin by the flag).
  salute: { ...STAND, elbows: [STAND.elbows[0], [-0.42, 1.4, 0.12]], hands: [STAND.hands[0], [-0.16, 1.62, 0.2]] },
}

const HIPS: [Point, Point] = [[0.11, 0.92, 0], [-0.11, 0.92, 0]]
const SHOULDERS: [Point, Point] = [[0.24, 1.42, 0], [-0.24, 1.42, 0]]
const HELMET: Point = [0, 1.68, 0.03]

function torso(suit: Look): MeshPrimitive[] {
  const body = latheMesh([[0.05, 0.84], [0.17, 0.86], [0.2, 1.0], [0.21, 1.3], [0.19, 1.47], [0.1, 1.53], [0.04, 1.55]], { texture: suit.texture, uv: () => suit.uv, segments: 14 })
  return [body, ...[0, 1].map((side) => ballMesh(SHOULDERS[side], 0.1, suit, { segments: 10 }))]
}

function head(): MeshPrimitive[] {
  return [ballMesh(HELMET, 0.17, evaLook('helmet'), { scaleY: 1.05 }), capMesh(HELMET, 0.176, { from: 55, to: 125, sweep: 150 }, evaLook('visor'))]
}

function pack(): MeshPrimitive[] {
  return [...boxMesh([0, 1.2, -0.28], [0.46, 0.62, 0.24], evaLook('pack')), ...boxMesh([0, 1.6, -0.27], [0.4, 0.18, 0.2], evaLook('pack')), ...boxMesh([0, 1.3, 0.22], [0.24, 0.11, 0.11], evaLook('metal'))]
}

function limbs({ knees, ankles, elbows, hands }: Joints): MeshPrimitive[] {
  const suit = evaLook('suit')
  return [0, 1].flatMap((side) => [
    ...limbMesh(HIPS[side], knees[side], 0.095, suit),
    ...limbMesh(knees[side], ankles[side], 0.085, suit),
    ...limbMesh(SHOULDERS[side], elbows[side], 0.075, suit),
    ...limbMesh(elbows[side], hands[side], 0.068, suit),
    ballMesh(hands[side], 0.06, evaLook('glove')),
    ...boot(ankles[side]),
  ])
}

function boot(ankle: Point): MeshPrimitive[] {
  return boxMesh([ankle[0], ankle[1] - 0.04, ankle[2] + 0.05], [0.13, 0.12, 0.3], evaLook('boot'))
}

// One figure in a pose, as one primitive (every part samples the palette).
export function astronaut(pose: Pose): MeshPrimitive {
  return mergePrimitives([...torso(evaLook('suit')), ...head(), ...pack(), ...limbs(JOINTS[pose])])
}

export function astronautPoses(): Map<Pose, MeshPrimitive[]> {
  return new Map(POSES.map((pose) => [pose, [astronaut(pose)]]))
}
