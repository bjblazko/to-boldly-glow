import { FLARE_ELEMENTS } from '../../app/src/lensFlare/flareElements'
import { SHAPE_CODES } from '../../app/src/lensFlare/flareLayout'
import { saveJson } from './assets'

// The web app's lens flare, element by element. The dirt on the lens stays there: before two eyes it
// would hang in the room.
export function exportFlare() {
  const elements = FLARE_ELEMENTS.filter(({ shape }) => shape !== 'dirt')
  saveJson('flare.json', elements.map((one) => ({
    color: one.color.map((channel) => channel * one.intensity),
    shape: [one.t, one.size, SHAPE_CODES[one.shape], one.blades ?? 0],
    style: [one.rotation ?? 0, one.dispersion ?? 0, one.softness ?? 0, one.stretch ?? 1],
  })))
}
