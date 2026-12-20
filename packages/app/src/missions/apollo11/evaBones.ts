// The moonwalkers' bones (evaSkeleton.ts moves them; the data pipeline's astronaut.ts builds one
// assembly per bone, in this order, standing at rest as below). The figure's own frame: y up, facing
// +Z, its feet on y = 0, its left side +x. At rest the legs and arms hang straight down, each limb's
// joints one above the other. Sizes APPROX, from photos of the A7L suit (about 1.85 m to the top of
// the purge system on the backpack).

export const BONES = ['body', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR', 'upperArmL', 'forearmL', 'upperArmR', 'forearmR'] as const
export type Bone = (typeof BONES)[number]

type Point = readonly [number, number, number]

// The joints of the left side (the right's mirrored in x), and the pelvis the body turns about.
export const JOINT = {
  pelvis: [0, 0.92, 0],
  hip: [0.11, 0.92, 0],
  knee: [0.11, 0.51, 0],
  ankle: [0.11, 0.12, 0],
  shoulder: [0.25, 1.4, 0],
  elbow: [0.25, 1.12, 0],
  wrist: [0.25, 0.87, 0],
} as const satisfies Record<string, Point>

export type JointName = keyof typeof JOINT
// 0: left (+x), 1: right.
export type Side = 0 | 1

export function joint(name: JointName, side: Side): [number, number, number] {
  const [x, y, z] = JOINT[name]
  return [side === 0 ? x : -x, y, z]
}

// A boot's sole under its ankle: its heel and toe (m from the ankle), as the figure stands on them.
export const SOLE = { below: 0.12, heel: -0.1, toe: 0.2 }
