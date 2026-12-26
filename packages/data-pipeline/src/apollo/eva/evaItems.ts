import type { MeshPrimitive } from '../../spacecraft/glbMesh'
import { plateMesh, strutMesh } from '../shapes'
import { ITEM_PARTS, type ItemPart } from '../../../../app/src/missions/apollo11/evaItemMotion'
import { evaLook } from './evaPalette'
import { boxMesh, type Point } from './evaShapes'

// What Apollo 11's crew set up on the Moon, each round its own foot (metres; x east, y up, z south,
// as the tour's ground): the flag, the TV camera on its tripod, the solar wind collector, the
// seismometer (PSEP) and the laser reflector (LRRR). Sizes from the flag's 3 x 5 ft (Platoff, NASA
// CR 188251) and photos; the rest APPROX.

// One assembly per part (the app's evaItemMotion.ts moves them): the flag's staff and its cloth on
// the crossbar, the collector's staff and its foil, the seismometer and its solar panels apart.
export const ITEMS = ITEM_PARTS
export type Item = ItemPart

export const FLAG_TEXTURE = 'flag.png'

const rod = (from: Point, to: Point, radius: number, swatch: Parameters<typeof evaLook>[0]) => {
  const look = evaLook(swatch)
  return strutMesh(from, to, { radius, texture: look.texture, uv: look.uv, sides: 6 })
}

// The flag on its crossbar, which the crew could not pull out all the way: the cloth 0.91 m high
// hangs in folds over about 1.3 m of its 1.52 m.
const FLAG = { top: 2.08, bottom: 1.17, reach: 1.32 }
function flag(): MeshPrimitive[] {
  return [rod([0, 0, 0], [0, 2.16, 0], 0.013, 'pole')]
}

function flagCloth(): MeshPrimitive[] {
  const { top, bottom, reach } = FLAG
  const folds = 6
  const strips = Array.from({ length: folds }, (_, i): MeshPrimitive => {
    const [x0, x1] = [0.03 + (reach * i) / folds, 0.03 + (reach * (i + 1)) / folds]
    const [z0, z1] = [(i % 2) * 0.06, ((i + 1) % 2) * 0.06]
    const [u0, u1] = [i / folds, (i + 1) / folds]
    const strip = plateMesh([[x0, bottom, z0], [x1, bottom, z1], [x1, top, z1], [x0, top, z0]], FLAG_TEXTURE, [0, 0])
    strip.uvs.set([u0, 1, u1, 1, u1, 0, u0, 0])
    return strip
  })
  return [rod([0, 2.1, 0], [reach + 0.04, 2.1, 0], 0.008, 'pole'), ...strips]
}

// The TV camera on its tripod, 1.2 m up.
function tv(): MeshPrimitive[] {
  const legs = [0, 1, 2].map((i) => {
    const angle = (i * 2 * Math.PI) / 3
    return rod([0, 1.22, 0], [0.42 * Math.cos(angle), 0, 0.42 * Math.sin(angle)], 0.012, 'metal')
  })
  return [...legs, ...boxMesh([0, 1.32, 0], [0.18, 0.18, 0.3], evaLook('metal')), ...boxMesh([0, 1.32, -0.18], [0.09, 0.09, 0.08], evaLook('black'))]
}

// The solar wind collector: aluminium foil hung on a staff, facing the Sun.
function swc(): MeshPrimitive[] {
  return [rod([0, 0, 0], [0, 1.5, 0], 0.012, 'pole')]
}

function swcFoil(): MeshPrimitive[] {
  return [plateMesh([[-0.15, 0.08, 0.02], [0.15, 0.08, 0.02], [0.15, 1.46, 0.02], [-0.15, 1.46, 0.02]], evaLook('silver').texture, evaLook('silver').uv)]
}

// The passive seismometer: its gold-wrapped body with an antenna, a solar panel to either side.
function psepPanels(): MeshPrimitive[] {
  const panel = (side: number) => plateMesh([[side * 0.25, 0.32, -0.32], [side * 1.1, 0.32, -0.32], [side * 1.1, 0.36, 0.32], [side * 0.25, 0.36, 0.32]], evaLook('glass').texture, evaLook('glass').uv)
  return [panel(1), panel(-1)]
}

function psep(): MeshPrimitive[] {
  return [...boxMesh([0, 0.32, 0], [0.44, 0.6, 0.44], evaLook('gold')), rod([0, 0.62, 0], [0, 0.95, 0.06], 0.01, 'metal'), ...boxMesh([0, 0.03, 0], [0.62, 0.06, 0.56], evaLook('silver'))]
}

// The laser reflector: a pallet, and on it the square of 100 prisms tilted up toward Earth, which
// stands two thirds of the way up the western sky.
function lrrr(): MeshPrimitive[] {
  const tilt = Math.tan((24 * Math.PI) / 180)
  const at = (x: number, z: number, lift: number): Point => [x, 0.3 + lift + x * tilt, z]
  const face = (lift: number, half: number, swatch: 'glass' | 'silver') => plateMesh([at(-half, half, lift), at(half, half, lift), at(half, -half, lift), at(-half, -half, lift)], evaLook(swatch).texture, evaLook(swatch).uv)
  return [...boxMesh([0, 0.07, 0], [0.62, 0.14, 0.52], evaLook('silver')), face(0, 0.26, 'silver'), face(0.012, 0.23, 'glass'), rod([0.1, 0.14, 0], [0.1, 0.3, 0], 0.03, 'metal'), rod([-0.1, 0.14, 0], [-0.1, 0.3 - 0.1 * tilt, 0], 0.03, 'metal')]
}

const BUILDERS: Record<Item, () => MeshPrimitive[]> = { flag, flagCloth, tv, swc, swcFoil, psep, psepPanels, lrrr }

export function evaItems(): Map<Item, MeshPrimitive[]> {
  return new Map(ITEMS.map((item) => [item, BUILDERS[item]()]))
}
