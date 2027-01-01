import { withPad } from '../../app/src/missions/apollo11/launchPad'
import type { ModelData } from '../../app/src/spacecraft/modelFile'
import { ASSETS, copy, model, picture, picturesOf, saveJson } from './assets'
import { GlbScene, partsOf, storeys } from './glb'
import { largeEnough } from './largeEnough'
import type { Fewer } from './simplify'

// The craft of the worlds beyond Tranquility Base: the cabins, Columbia, the launcher on its pad and
// the Saturn V, Voyager and its record; small ones for the menu.

interface Export {
  model: string
  file: string
  prefix: string
  // The assemblies left out.
  without?: string[]
  // One node for each of these assemblies; the others together in one.
  apart?: string[]
  // The others not in one but in storeys so high (m).
  storey?: number
  // Every assembly a node of its own, how they come apart in vehicles.json.
  parts?: string
  less?: Fewer
  // Pieces shorter or thinner than this (m) are left out.
  least?: { long: number; thick: number }
}

const EXPORTS: Export[] = [
  { model: 'eagle/cockpit', file: 'eagle-cabin', prefix: '', less: { ratio: 0.25, error: 0.002 } },
  { model: 'columbia/csm', file: 'columbia', prefix: 'csm-', without: ['smInside', 'person'] },
  { model: 'columbia/cockpit', file: 'columbia-cabin', prefix: 'cab-', less: { ratio: 0.2, error: 0.002 } },
  { model: 'columbia/cabin', file: 'columbia-today', prefix: 'scan-', less: { ratio: 0.45, error: 0.001 } },
  { model: 'saturnV/saturnV', file: 'saturn', prefix: 'sat-', without: ['sivbInside', 'siiInside', 'sicInside', 'lm', 'person'] },
  { model: 'voyager/voyager', file: 'voyager', prefix: 'voy-', apart: ['record'] },
  { model: 'saturnV/saturnV', file: 'parts-saturnV', prefix: 'sat-', parts: 'saturnV' },
  { model: 'columbia/csm', file: 'parts-columbia', prefix: 'csm-', parts: 'columbia' },
  { model: 'eagle/lm', file: 'parts-eagle', prefix: '', parts: 'eagle' },
  { model: 'voyager/voyager', file: 'parts-voyager', prefix: 'voy-', parts: 'voyager' },
  { model: 'launcher/launcher', file: 'parts-launcher', prefix: 'pad-', without: ['slidewire'], parts: 'launcher', less: { ratio: 0.25, error: 0.002 }, least: { long: 1.2, thick: 0.12 } },
  { model: 'launcher/crawler', file: 'parts-crawler', prefix: 'pad-', parts: 'crawler', less: { ratio: 0.6, error: 0.001 } },
]

function add(scene: GlbScene, from: ModelData, { without = [], apart = [], storey, least }: Pick<Export, 'without' | 'apart' | 'storey' | 'least'>): void {
  const seen = (parts: ReturnType<typeof partsOf>) => (least ? parts.map(({ material, mesh }) => ({ material, mesh: largeEnough(mesh, least.long, least.thick) })) : parts)
  const ids = from.description.assemblies.map(({ id }) => id)
  const body = partsOf(from, (a) => !without.includes(ids[a]) && !apart.includes(ids[a]))
  if (storey) storeys(body, storey).forEach((parts, i) => scene.add(`body${i}`, parts))
  else scene.add('body', seen(body))
  for (const id of apart) scene.add(id, seen(partsOf(from, (a) => ids[a] === id)))
}

const vehicles: Record<string, unknown> = {}

function aboutParts({ description }: ModelData) {
  const { bounds, anchors } = description
  return { bounds, parts: description.assemblies.map(({ id, kind, explode, hinge }) => ({ id, kind: kind ?? 'solid', explode, hinge, anchor: anchors?.[id] })) }
}

async function write(one: Export): Promise<void> {
  const scene = new GlbScene(one.prefix)
  const from = model(one.model)
  const all = from.description.assemblies.map(({ id }) => id)
  add(scene, from, one.parts ? { ...one, apart: all.filter((id) => !one.without?.includes(id)) } : one)
  if (one.parts) vehicles[one.parts] = aboutParts(from)
  await scene.write(`${ASSETS}${one.file}.glb`, one.less)
  await picturesOf(one.model, one.prefix)
}

// The launcher and pad 39A round it. The arms that swing away at liftoff are nodes of their own;
// how each does is in pad.json (their hinges, in the launcher's frame: x west, y up, z north).
const SWINGING = ['mast1', 'mast2', 'mast3', 'cover1', 'cover2', 'cover3', 'damperArm', 'crewArm', 'serviceArms', 'intertankArm']
const PICTURE_SIDE = 3200

// Where the rocket stands in the aerial photographs (m east and north of their middle).
const MOUNT = [1, -14]
const onPhotograph = (east: number, north: number): [number, number] => [0.5 + (east + MOUNT[0]) / PICTURE_SIDE, 0.5 - (north + MOUNT[1]) / PICTURE_SIDE]

async function writeGround(launcher: ModelData): Promise<void> {
  const whole = withPad(launcher, onPhotograph, 'launch-pad.jpg')
  const last = whole.description.assemblies.length - 1
  const pad = new GlbScene('pad-')
  pad.add('pad', partsOf(whole, (a) => a === last))
  await pad.write(`${ASSETS}pad.glb`, { ratio: 0.12, error: 0.0004 })
}

// The way out's wire, 700 m long and a hand thick: made simpler it would be gone.
async function writeWire(launcher: ModelData): Promise<void> {
  const wire = new GlbScene('pad-')
  wire.add('slidewire', partsOf(launcher, (a) => launcher.description.assemblies[a]?.id === 'slidewire'))
  await wire.write(`${ASSETS}slidewire.glb`)
}

async function writePad(): Promise<void> {
  const launcher = model('launcher/launcher')
  const tower = new GlbScene('pad-')
  add(tower, launcher, { without: ['rocket', 'person', 'slidewire'], apart: SWINGING, storey: 12 })
  await tower.write(`${ASSETS}launcher.glb`, { ratio: 0.2, error: 0.003 })
  await writeWire(launcher)
  await writeGround(launcher)
  await picturesOf('launcher/launcher', 'pad-')
  await picture('data/apollo11/launch-pad.jpg', 'pad-launch-pad.jpg', 4096)
  await picture('data/apollo11/launch-cape.jpg', 'launch-cape.jpg', 2048)
  const hinges = Object.fromEntries(launcher.description.assemblies.flatMap(({ id, hinge }) => (hinge && SWINGING.includes(id) ? [[id, hinge]] : [])))
  saveJson('pad.json', { hinges })
}

// Small ones for the menu, where a hand's width shows no more.
const SMALL: Export[] = [
  { model: 'eagle/lm', file: 'small-eagle', prefix: '', without: ['descentInside', 'ascentInside', 'person'], less: { ratio: 0.3, error: 0.01 } },
  { model: 'voyager/voyager', file: 'small-voyager', prefix: 'voy-', less: { ratio: 0.5, error: 0.01 } },
  { model: 'saturnV/saturnV', file: 'small-saturn', prefix: 'sat-', without: ['sivbInside', 'siiInside', 'sicInside', 'lm', 'person'], less: { ratio: 0.4, error: 0.004 } },
  { model: 'columbia/csm', file: 'small-columbia', prefix: 'csm-', without: ['smInside', 'person'] },
  { model: 'launcher/launcher', file: 'small-launcher', prefix: 'pad-', without: ['rocket', 'person', 'slidewire'], less: { ratio: 0.12, error: 0.02 }, least: { long: 10, thick: 1.1 } },
]

export async function exportSmall(): Promise<void> {
  for (const one of SMALL) await write(one)
}

export async function exportCraft(): Promise<void> {
  for (const one of EXPORTS) await write(one)
  saveJson('vehicles.json', vehicles)
  await writePad()
  copy('models/voyager/record-cover.jpg', 'textures/record-cover.jpg')
  copy('models/voyager/record-label.jpg', 'textures/record-label.jpg')
}
