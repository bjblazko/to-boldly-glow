import { BONES, joint, JOINT, SOLE, type Bone, type Side } from '../../../../app/src/missions/apollo11/evaBones'
import type { MeshPrimitive } from '../../spacecraft/glbMesh'
import { mergePrimitives, type ProfilePoint } from '../latheMesh'
import { placedLathe, strutMesh } from '../shapes'
import { ballMesh, boxMesh, capMesh, moved, type Look, type Point } from './evaShapes'
import { evaLook } from './evaPalette'

// An astronaut on the Moon in the A7L suit, one assembly per bone (the app's evaBones.ts; it moves
// them): the suit's white layers bulky round the body, ribbed where it bends (the convolutes at
// shoulder, elbow, knee), the pressure helmet under the visor assembly's white shell with its gold
// visor down, the backpack (PLSS) with the oxygen purge system on top, the control box on the
// chest with the blue and red hoses to the suit's connectors, the lunar overshoes with their ribbed
// soles, the gloves with their blue fingertips, the flag on the left shoulder, the backpack's
// straps over the shoulders, the lower legs grey with the dust (as in NASA's photos AS11-40-5903 and
// -5948; Apollo 11's suits had no red commander's stripes yet). Sizes APPROX, from photos; at
// rest, the limbs hanging straight down.

const SEGMENTS = 16
const suit = () => evaLook('suit')

// A limb's sleeve down its rest axis (under the joint `top`): radius against the height above the
// joint `bottom` (the profile from the bottom up).
function sleeve(side: Side, top: 'hip' | 'shoulder' | 'knee' | 'elbow', profile: readonly ProfilePoint[], look: Look = suit()): MeshPrimitive {
  const [x, , z] = joint(top, side)
  return placedLathe(profile, [x, z], 0, { texture: look.texture, uv: () => look.uv, segments: SEGMENTS })
}

// The ribs of a convolute: bulges round the axis between two heights.
function ribs(from: number, to: number, { count, radius, depth }: { count: number; radius: number; depth: number }): ProfilePoint[] {
  return Array.from({ length: count * 2 + 1 }, (_, i) => [radius + (i % 2 === 1 ? depth : 0), from + ((to - from) * i) / (count * 2)] as ProfilePoint)
}

function thigh(side: Side): MeshPrimitive[] {
  const [knee, hip] = [JOINT.knee[1], JOINT.hip[1]]
  return [sleeve(side, 'hip', [[0.1, knee + 0.04], [0.11, knee + 0.12], [0.124, hip - 0.16], [0.13, hip - 0.05], [0.115, hip + 0.02]]), ...pocket(side)]
}

// The thigh's utility pocket on the left leg, a flap on the right.
function pocket(side: Side): MeshPrimitive[] {
  const [x, , z] = joint('hip', side)
  return boxMesh([x + (side === 0 ? 0.02 : -0.02), JOINT.hip[1] - 0.24, z + 0.11], [0.12, 0.16, 0.04], evaLook('convolute'))
}

// The shin, its lower half grey with the dust kicked up.
function shin(side: Side): MeshPrimitive[] {
  const [ankle, knee] = [JOINT.ankle[1], JOINT.knee[1]]
  const dusty = ankle + (knee - ankle) * 0.45
  const profile: ProfilePoint[] = [[0.0955, dusty], [0.1, knee - 0.18], ...ribs(knee - 0.1, knee + 0.08, { count: 3, radius: 0.1, depth: 0.012 }), [0.102, knee + 0.1]]
  const dust: ProfilePoint[] = [[0.08, ankle + 0.02], [0.088, ankle + 0.1], [0.0955, dusty]]
  return [sleeve(side, 'knee', profile), sleeve(side, 'knee', dust, evaLook('dust')), ballMesh(joint('knee', side), 0.102, suit(), { segments: 12 })]
}

// The lunar overshoe: its white upper, the tongue strap, the ribbed blue-grey sole.
function foot(side: Side): MeshPrimitive[] {
  const [x, y, z] = joint('ankle', side)
  const sole = y - SOLE.below
  const middle = z + (SOLE.heel + SOLE.toe) / 2
  const length = SOLE.toe - SOLE.heel
  return [
    ...boxMesh([x, sole + 0.065, middle], [0.165, 0.11, length - 0.02], evaLook('boot')),
    ...boxMesh([x, sole + 0.12, z + 0.0], [0.16, 0.09, 0.16], evaLook('boot')),
    ballMesh([x, sole + 0.07, z + SOLE.toe - 0.04], 0.08, evaLook('boot'), { scaleY: 0.75, segments: 10 }),
    ...boxMesh([x, sole + 0.012, middle], [0.18, 0.024, length + 0.01], evaLook('sole')),
    ...boxMesh([x, y + 0.02, z], [0.19, 0.035, 0.19], evaLook('convolute')),
  ]
}

function upperArm(side: Side): MeshPrimitive[] {
  const [elbow, shoulder] = [JOINT.elbow[1], JOINT.shoulder[1]]
  const profile: ProfilePoint[] = [[0.07, elbow + 0.02], [0.076, elbow + 0.1], ...ribs(shoulder - 0.16, shoulder - 0.02, { count: 3, radius: 0.082, depth: 0.01 }), [0.07, shoulder + 0.06]]
  return [sleeve(side, 'shoulder', profile), ballMesh(joint('shoulder', side), 0.1, suit(), { segments: 12 }), ...(side === 0 ? flagPatch() : [])]
}

// The flag on the left shoulder (its stars toward the front): white, three red stripes, the blue
// canton - read as a flag from a few metres.
function flagPatch(): MeshPrimitive[] {
  const [x, y, z] = joint('shoulder', 0)
  const [out, top] = [x + 0.084, y - 0.09]
  const stripe = (k: number, front: number) => boxMesh([out + 0.003, top - 0.006 - k * 0.0125, z - 0.05 + (0.1 + front) / 2 - front], [0.004, 0.0062, 0.1 - front], evaLook('flagRed'))
  return [
    ...boxMesh([out, top - 0.032, z], [0.004, 0.066, 0.104], evaLook('suit')),
    ...[0, 1, 2].flatMap((k) => stripe(k, 0.045)),
    ...[3, 4, 5].flatMap((k) => stripe(k, 0)),
    ...boxMesh([out + 0.004, top - 0.017, z + 0.03], [0.004, 0.034, 0.044], evaLook('flagBlue')),
  ]
}

// The forearm with the elbow's ribs, the wrist's disconnect ring, the glove.
function forearm(side: Side): MeshPrimitive[] {
  const [wrist, elbow] = [JOINT.wrist[1], JOINT.elbow[1]]
  const profile: ProfilePoint[] = [[0.058, wrist + 0.02], [0.064, wrist + 0.08], ...ribs(elbow - 0.07, elbow + 0.07, { count: 3, radius: 0.07, depth: 0.01 }), [0.068, elbow + 0.09]]
  const [x, , z] = joint('wrist', side)
  return [sleeve(side, 'elbow', profile), ballMesh(joint('elbow', side), 0.072, suit(), { segments: 12 }), placedLathe([[0.064, 0], [0.066, 0.01], [0.066, 0.035], [0.06, 0.045]], [x, z], wrist - 0.02, { texture: evaLook('metal').texture, uv: () => evaLook('metal').uv, segments: SEGMENTS }), ...glove(side)]
}

function glove(side: Side): MeshPrimitive[] {
  const [x, y, z] = joint('wrist', side)
  const inward = side === 0 ? -1 : 1
  return [
    ballMesh([x, y - 0.08, z + 0.01], 0.055, evaLook('glove'), { scaleY: 1.45, segments: 10 }),
    ballMesh([x + inward * 0.035, y - 0.06, z + 0.04], 0.022, evaLook('glove'), { scaleY: 1.6, segments: 8 }),
    ballMesh([x, y - 0.155, z + 0.015], 0.04, evaLook('fingertip'), { scaleY: 0.8, segments: 8 }),
  ]
}

// The body: the suit's trunk and briefs, the neck ring, the helmet under the visor assembly, the
// backpack and its purge system, the chest's control box, the hoses.
function body(): MeshPrimitive[] {
  const look = suit()
  const round = placedLathe([[0.03, 0.8], [0.17, 0.82], [0.21, 0.92], [0.195, 1.04], [0.205, 1.22], [0.215, 1.36], [0.18, 1.48], [0.1, 1.55], [0.04, 1.57]], [0, 0.01], 0, { texture: look.texture, uv: () => look.uv, segments: 20 })
  const trunk = flattened(round, TRUNK_DEPTH)
  return [trunk, ...[0, 1].flatMap((side) => thighTop(side as Side)), ...helmet(), ...pack(), ...chest()]
}

// The trunk broader than deep (some 43 by 31 cm, the suit over the chest): a round body squeezed
// front to back about its axis.
const TRUNK_DEPTH = 0.72
function flattened(primitive: MeshPrimitive, depth: number): MeshPrimitive {
  const positions = Float32Array.from(primitive.positions, (value, i) => (i % 3 === 2 ? 0.01 + (value - 0.01) * depth : value))
  const normals = Float32Array.from(primitive.normals, (value, i) => (i % 3 === 2 ? value / depth : value))
  for (let i = 0; i < normals.length; i += 3) {
    const length = Math.hypot(normals[i], normals[i + 1], normals[i + 2]) || 1
    for (let k = 0; k < 3; k++) normals[i + k] /= length
  }
  return { ...primitive, positions, normals }
}

// Where each leg meets the trunk: a round hip, so the thigh turns inside it.
function thighTop(side: Side): MeshPrimitive[] {
  return [ballMesh(joint('hip', side), 0.125, suit(), { segments: 12 })]
}

const HELMET: Point = [0, 1.69, 0.04]
function helmet(): MeshPrimitive[] {
  const ring = evaLook('metal')
  return [
    placedLathe([[0.13, 0], [0.135, 0.02], [0.13, 0.04]], [0, 0.03], 1.53, { texture: ring.texture, uv: () => ring.uv, segments: SEGMENTS }),
    ballMesh(HELMET, 0.175, evaLook('helmet'), { scaleY: 1.06, segments: 16 }),
    capMesh(HELMET, 0.183, { from: 58, to: 122, sweep: 160 }, evaLook('visor')),
    capMesh(HELMET, 0.186, { from: 50, to: 58, sweep: 170 }, evaLook('helmet')),
  ]
}

// The backpack (PLSS) and the purge system on it, its straps over the shoulders to the chest.
function pack(): MeshPrimitive[] {
  const look = evaLook('convolute')
  const piece = (from: Point, to: Point) => strutMesh(from, to, { radius: 0.016, texture: look.texture, uv: look.uv, sides: 6 })
  const strap = (side: number) => [piece([side * 0.13, 1.47, -0.17], [side * 0.13, 1.56, 0]), piece([side * 0.13, 1.56, 0], [side * 0.12, 1.42, 0.16])]
  return [
    ...strap(1),
    ...strap(-1),
    // Its cover's edges rounded off (three boxes, each a little short of the others' edges).
    ...boxMesh([0, 1.2, -0.3], [0.47, 0.6, 0.21], evaLook('pack')),
    ...boxMesh([0, 1.2, -0.3], [0.43, 0.64, 0.21], evaLook('pack')),
    ...boxMesh([0, 1.2, -0.3], [0.43, 0.6, 0.25], evaLook('pack')),
    ...boxMesh([0, 1.6, -0.29], [0.42, 0.17, 0.19], evaLook('pack')),
    ...boxMesh([0, 1.6, -0.29], [0.39, 0.19, 0.21], evaLook('pack')),
    ...boxMesh([0, 1.2, -0.43], [0.42, 0.56, 0.02], evaLook('convolute')),
    ...[1, -1].flatMap((side) => boxMesh([side * 0.2, 1.58, -0.18], [0.04, 0.05, 0.1], evaLook('metal'))),
  ]
}

// The remote control unit on the chest, and the hoses from the backpack to the suit's connectors
// (oxygen in blue, out red).
function chest(): MeshPrimitive[] {
  const hose = (side: number, look: Look): MeshPrimitive => strutMesh([side * 0.17, 1.38, -0.16], [side * 0.11, 1.1, 0.15], { radius: 0.02, texture: look.texture, uv: look.uv, sides: 8 })
  return [
    ...boxMesh([0, 1.31, 0.21], [0.24, 0.12, 0.1], evaLook('metal')),
    ...boxMesh([0, 1.34, 0.265], [0.2, 0.06, 0.012], evaLook('black')),
    hose(1, evaLook('hoseBlue')),
    hose(-1, evaLook('hoseRed')),
    ...[1, -1].map((side) => moved(ballMesh([0, 0, 0], 0.028, evaLook(side > 0 ? 'hoseBlue' : 'hoseRed'), { segments: 8 }), [side * 0.11, 1.1, 0.155])),
  ]
}

const PARTS: Record<Bone, () => MeshPrimitive[]> = {
  body,
  thighL: () => thigh(0),
  shinL: () => shin(0),
  footL: () => foot(0),
  thighR: () => thigh(1),
  shinR: () => shin(1),
  footR: () => foot(1),
  upperArmL: () => upperArm(0),
  forearmL: () => forearm(0),
  upperArmR: () => upperArm(1),
  forearmR: () => forearm(1),
}

// The figure, one primitive per bone (every part samples the palette).
export function astronautParts(): Map<Bone, MeshPrimitive[]> {
  return new Map(BONES.map((bone) => [bone, [mergePrimitives(PARTS[bone]())]]))
}

