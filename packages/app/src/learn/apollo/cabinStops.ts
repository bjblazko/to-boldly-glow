import type { Vec3 } from '../../math/tuples'
import boxes from './cabinBoxes.json'

// The stops of the tours on board Eagle and Columbia: where one's eyes are, and which controls or
// pieces of equipment are framed there. The web app and the headset (packages/vr) show the same.
// The boxes come from the models themselves: packages/data-pipeline/src/buildCabinBoxes.ts.

// A thing's lowest and highest corner, in its craft's frame (m).
export type Box = readonly [Vec3, Vec3]

export interface CabinStop<Name extends string> {
  eye: Vec3
  frames: Name[]
  // Columbia's crew lay on their couches, heads toward the side hatch; here one stands up in her
  // instead, as before the lower equipment bay.
  upright?: boolean
}

// Not in the models, but told about: where the handbooks have them.
const EAGLE_AREAS = {
  // On the wall behind the Commander, at z 0.69 m (TN D-6737, page 12: "the +Z27 bulkhead").
  wasteArea: [[0.4, 4.2, 0.62], [0.78, 4.62, 0.69]],
} as const
const COLUMBIA_AREAS = {
  // Under the left couch, where one of the two sleeping bags hung (TN D-6737, page 4).
  sleepingPlace: [[-0.85, 7.6, 0.1], [-0.35, 8.1, 1.0]],
} as const

export type EagleFrame = keyof typeof boxes.eagle | keyof typeof EAGLE_AREAS
export type ColumbiaFrame = keyof typeof boxes.columbia | keyof typeof COLUMBIA_AREAS

const EAGLE_BOXES = { ...boxes.eagle, ...EAGLE_AREAS } as unknown as Record<EagleFrame, Box>
const COLUMBIA_BOXES = { ...boxes.columbia, ...COLUMBIA_AREAS } as unknown as Record<ColumbiaFrame, Box>
export const CABIN_BOXES: Record<'eagle' | 'columbia', Record<string, Box>> = { eagle: EAGLE_BOXES, columbia: COLUMBIA_BOXES }

export const EAGLE_STOPS = {
  // Where the scales on the window's two panes cover each other: worked out from the model.
  windowScale: { eye: [0.58, 5.258, 1.396], frames: ['windowScale'] },
  attitudeController: { eye: [0.42, 5.0, 0.85], frames: ['attitudeController'] },
  thrustController: { eye: [0.6, 5.0, 0.9], frames: ['thrustController'] },
  attitudeBall: { eye: [0.4, 5.2, 1.1], frames: ['attitudeBall'] },
  tapeMeter: { eye: [0.25, 5.22, 1.15], frames: ['tapeMeter', 'contactLight'] },
  computer: { eye: [0.05, 5.0, 0.95], frames: ['computer'] },
  abort: { eye: [0.1, 5.12, 1.2], frames: ['abort', 'abortStage'] },
  engine: { eye: [0.5, 5.05, 1.0], frames: ['engineArm', 'engineStart', 'engineStop'] },
  warningLights: { eye: [0.25, 5.12, 1.25], frames: ['warningLights'] },
  breakers: { eye: [-0.15, 5.2, 1.0], frames: ['breakers', 'engineArmBreaker'] },
  telescope: { eye: [0, 5.15, 0.85], frames: ['telescope'] },
  hoses: { eye: [-0.2, 4.95, 1.4], frames: ['hoses'] },
  oxygen: { eye: [-0.45, 5.1, 1.15], frames: ['oxygenValves'] },
  air: { eye: [0.3, 5.0, 0.05], frames: ['canisters'] },
  water: { eye: [0.05, 4.78, 1.1], frames: ['waterGun', 'waterValves'] },
  toilet: { eye: [0.5, 4.85, 1.35], frames: ['wasteArea'] },
  sleep: { eye: [0, 5.05, 1.3], frames: ['engineCover'] },
  backpack: { eye: [0.35, 5.1, 1.3], frames: ['backpack', 'rearBags'] },
  forwardHatch: { eye: [0, 4.75, 0.6], frames: ['forwardHatch'] },
  overheadHatch: { eye: [0, 4.75, 1.0], frames: ['overheadHatch'] },
} satisfies Record<string, CabinStop<EagleFrame>>

export const COLUMBIA_STOPS = {
  attitudeController: { eye: [-0.7, 8.51, 0.8], frames: ['attitudeController'], upright: true },
  translationController: { eye: [-0.7, 8.62, 0.6], frames: ['translationController'], upright: true },
  attitudeBall: { eye: [-0.67, 8.36, 0.68], frames: ['attitudeBall'] },
  computer: { eye: [-0.33, 8.36, 0.66], frames: ['computer'] },
  engine: { eye: [-0.72, 8.28, 0.5], frames: ['engineSwitches', 'thrustOn'] },
  entryMonitor: { eye: [-0.57, 8.36, 0.82], frames: ['entryMonitor'] },
  warningLights: { eye: [0, 8.42, 0.92], frames: ['warningLights'] },
  fuelCells: { eye: [0.68, 8.28, 0.68], frames: ['fuelCells'] },
  cabinPressure: { eye: [0.12, 8.36, 0.7], frames: ['cabinPressure'] },
  oxygen: { eye: [-0.75, 8.5, 0.6], frames: ['oxygenValves', 'cabinRelief'] },
  suitFlow: { eye: [-0.1, 8.8, 0.1], frames: ['suitFlow'], upright: true },
  water: { eye: [-0.14, 8.93, 0.05], frames: ['hotWater', 'coldWater', 'waterNozzle'], upright: true },
  toilet: { eye: [0.28, 7.95, -0.25], frames: ['urineDump', 'wasteDoor', 'wasteVent'], upright: true },
  sleep: { eye: [0, 8.6, -0.35], frames: ['sleepingPlace'], upright: true },
  navigation: { eye: [0.03, 8.75, 0.05], frames: ['telescope', 'sextant', 'navigatorComputer'], upright: true },
  parachutes: { eye: [-0.5, 8.2, 0.66], frames: ['parachutes', 'altimeter'] },
  sideHatch: { eye: [0, 8.6, 0.35], frames: ['sideHatch'], upright: true },
  forwardHatch: { eye: [0, 8.8, 0.05], frames: ['forwardHatch'] },
} satisfies Record<string, CabinStop<ColumbiaFrame>>

export type EagleStopId = keyof typeof EAGLE_STOPS
export type ColumbiaStopId = keyof typeof COLUMBIA_STOPS

// The middle of all that is framed at a stop: where one looks.
export function lookedAt(craft: 'eagle' | 'columbia', stop: CabinStop<string>): Vec3 {
  const framed = stop.frames.map((name) => CABIN_BOXES[craft][name])
  return [0, 1, 2].map((k) => (Math.min(...framed.map(([low]) => low[k])) + Math.max(...framed.map(([, high]) => high[k]))) / 2) as Vec3
}

// The shot's name for a stop (VehicleStage.shot).
export const stopShot = (id: string) => `stop-${id}`

export function cornersOf([low, high]: Box): Vec3[] {
  return Array.from({ length: 8 }, (_, i): Vec3 => [i & 1 ? high[0] : low[0], i & 2 ? high[1] : low[1], i & 4 ? high[2] : low[2]])
}
