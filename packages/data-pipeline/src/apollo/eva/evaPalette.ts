import { swatchUv, type Rgb } from '../palette'
import type { Look } from './evaShapes'

// The moonwalk's colours, one swatch each (apollo/palette.ts): the suit's white beta cloth, the
// visor's gold, grey boots and gloves, metal, the experiments' gold and silver foil, the reflector's
// dark glass, the ground pressed by a boot.

export const EVA_PALETTE_TEXTURE = 'palette.png'

const SWATCHES = {
  suit: [232, 231, 222],
  helmet: [238, 238, 236],
  visor: [196, 146, 58],
  pack: [226, 225, 218],
  glove: [182, 186, 190],
  boot: [168, 168, 164],
  metal: [150, 152, 156],
  gold: [205, 160, 70],
  silver: [196, 198, 202],
  glass: [28, 32, 40],
  black: [24, 24, 24],
  pole: [210, 210, 206],
  // The suit's ribs and straps a shade off its white, the overshoes' soles, the gloves' blue
  // silicone fingertips, the hoses' connectors (oxygen in blue, out red).
  convolute: [214, 213, 204],
  sole: [74, 82, 96],
  fingertip: [62, 96, 158],
  hoseBlue: [70, 112, 176],
  hoseRed: [176, 64, 54],
  // The dust on the lower legs; the flag patch's red and blue.
  dust: [150, 148, 142],
  flagRed: [178, 34, 52],
  flagBlue: [60, 59, 110],
} as const satisfies Record<string, Rgb>

export type Swatch = keyof typeof SWATCHES
export const SWATCH_NAMES = Object.keys(SWATCHES) as Swatch[]
export const EVA_PALETTE: Rgb[] = SWATCH_NAMES.map((name) => SWATCHES[name])

export function evaLook(name: Swatch): Look {
  return { texture: EVA_PALETTE_TEXTURE, uv: swatchUv(SWATCH_NAMES, name) }
}
