import { mat4, vec3 } from 'gl-matrix'
import { BONES, joint, SOLE, type Bone, type Side } from './evaBones'

// A moonwalker's bones put in a pose (evaBones.ts): each bone's matrix in the figure's own frame,
// as the model's per-assembly fold (modelHinge.ts) takes it - three rows of rotation and move.
// The legs' angles are the world's, not the leaning body's: a figure leaning forward still stands
// on its feet. The figure is set down on its lower foot (and lifted off the ground by `lift`).

// A limb's angles (radians): forward of hanging straight down (`flex`), out to its side (`spread`),
// its knee or elbow bent (`bend`); a foot's toe down of flat (`toe`).
export interface Limb {
  flex: number
  spread: number
  bend: number
  toe?: number
}

export interface FigurePose {
  // Off the ground (m), leaning forward, rolled to its left, turned to its left (radians).
  lift: number
  lean: number
  sway: number
  turn: number
  legs: readonly [Limb, Limb]
  arms: readonly [Limb, Limb]
}

const sign = (side: Side) => (side === 0 ? 1 : -1)

// A turn about a point: move it to the origin, turn, move back.
function about(point: readonly number[], turn: mat4): mat4 {
  const m = mat4.fromTranslation(mat4.create(), point)
  mat4.multiply(m, m, turn)
  return mat4.translate(m, m, [-point[0], -point[1], -point[2]])
}

const turnX = (angle: number) => mat4.fromXRotation(mat4.create(), angle)
const turnZ = (angle: number) => mat4.fromZRotation(mat4.create(), angle)
const then = (a: mat4, b: mat4) => mat4.multiply(mat4.create(), a, b)

function bodyMatrix(pose: FigurePose): mat4 {
  const turn = then(then(mat4.fromYRotation(mat4.create(), pose.turn), turnZ(-pose.sway)), turnX(pose.lean))
  return about(joint('pelvis', 0), turn)
}

// A leg's three bones, from the body (its angles made the world's again: the body's lean and roll taken back).
function leg(body: mat4, pose: FigurePose, side: Side): [mat4, mat4, mat4] {
  const limb = pose.legs[side]
  const flex = limb.flex + pose.lean
  const thigh = then(body, about(joint('hip', side), then(turnZ(sign(side) * limb.spread + pose.sway), turnX(-flex))))
  const shin = then(thigh, about(joint('knee', side), turnX(limb.bend)))
  const foot = then(shin, about(joint('ankle', side), turnX((limb.toe ?? 0) + limb.flex - limb.bend)))
  return [thigh, shin, foot]
}

function arm(body: mat4, pose: FigurePose, side: Side): [mat4, mat4] {
  const limb = pose.arms[side]
  const upper = then(body, about(joint('shoulder', side), then(turnZ(sign(side) * limb.spread), turnX(-limb.flex))))
  return [upper, then(upper, about(joint('elbow', side), turnX(-limb.bend)))]
}

// How high the lower sole's lowest point is in a pose.
function lowestSole(feet: readonly mat4[]): number {
  let lowest = Infinity
  for (const [index, foot] of feet.entries()) {
    const ankle = joint('ankle', index as Side)
    for (const along of [SOLE.heel, SOLE.toe]) {
      const p = vec3.transformMat4(vec3.create(), [ankle[0], ankle[1] - SOLE.below, ankle[2] + along], foot)
      lowest = Math.min(lowest, p[1])
    }
  }
  return lowest
}

// Every bone's matrix in a pose, by bone.
export function boneMatrices(pose: FigurePose): Record<Bone, mat4> {
  const body = bodyMatrix(pose)
  const [thighL, shinL, footL] = leg(body, pose, 0)
  const [thighR, shinR, footR] = leg(body, pose, 1)
  const [upperArmL, forearmL] = arm(body, pose, 0)
  const [upperArmR, forearmR] = arm(body, pose, 1)
  const bones = { body, thighL, shinL, footL, thighR, shinR, footR, upperArmL, forearmL, upperArmR, forearmR }
  const down = mat4.fromTranslation(mat4.create(), [0, pose.lift - lowestSole([footL, footR]), 0])
  for (const bone of BONES) mat4.multiply(bones[bone], down, bones[bone])
  return bones
}

// The pose as the model's folds, one per assembly (by its id; the identity for any other).
export function boneFolds(pose: FigurePose, assemblies: readonly { id: string }[]): Float32Array[] {
  const bones = boneMatrices(pose)
  return assemblies.map(({ id }) => rows(bones[id as Bone] ?? mat4.create()))
}

// A column-major matrix as three rows of [rotation | move].
function rows(m: mat4): Float32Array {
  return Float32Array.of(m[0], m[4], m[8], m[12], m[1], m[5], m[9], m[13], m[2], m[6], m[10], m[14])
}
