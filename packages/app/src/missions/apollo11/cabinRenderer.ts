import { mat4, vec3 } from 'gl-matrix'
import type { Viewpoint } from '../../camera/viewpoint'
import { COLUMBIA } from '../../learn/apollo/columbiaVehicle'
import { EAGLE } from '../../learn/apollo/eagleVehicle'
import { loadVehicleModel } from '../../learn/vehicle/vehicleAssets'
import type { VehicleModel } from '../../learn/vehicle/vehicleConfig'
import type { Vec3 } from '../../math/tuples'
import type { ModelData } from '../../spacecraft/modelFile'
import { ModelRenderer, type Lamp, type ModelContext } from '../../spacecraft/modelRenderer'
import type { Craft } from './apollo11Scene'

// The tour's cabins (shots.ts's cabin shots): Columbia's and Eagle's cockpits from the vehicle
// lessons (Project Apollo - NASSP's), in their craft's model frame, drawn instead of the craft's
// outside while the camera is in it. Lit by their floodlights, and by the Sun through the windows
// only (the cockpit casts its own shadows) - the glass left out, so what is outside shows.

const COCKPITS: Record<Craft, VehicleModel> = { columbia: COLUMBIA.models[2], eagle: EAGLE.models[1] }
// The panes (Eagle's own assembly; Columbia's cockpit has open windows).
const GLASS = new Set(['windows'])
// The Sun through a window: brighter than in the lessons' room, where it stands for daylight.
const SUN_IN = 0.9
const NO_HIGHLIGHT = { assembly: -1, strength: 0 }

interface Cockpit {
  config: VehicleModel
  data: ModelData
  renderer: ModelRenderer
}

export class CabinRenderer {
  private shown: Cockpit | null = null

  private constructor(private readonly cockpits: Record<Craft, Cockpit>) {}

  static async create(models: ModelContext): Promise<CabinRenderer> {
    const load = async (config: VehicleModel): Promise<Cockpit> => {
      const { data } = await loadVehicleModel(models, config)
      return { config, data, renderer: await ModelRenderer.create(models, data, config.url, { shadows: true }) }
    }
    const [columbia, eagle] = await Promise.all([load(COCKPITS.columbia), load(COCKPITS.eagle)])
    return new CabinRenderer({ columbia, eagle })
  }

  // `world`: the craft's model frame, camera-relative metres; `sunlit`: how much of the Sun reaches
  // the craft (0 in a body's shadow).
  prepare(viewpoint: Viewpoint, frame: { craft: Craft | null; world: mat4; toSun: Vec3; sunlit: number }): void {
    this.shown = frame.craft ? this.cockpits[frame.craft] : null
    if (!this.shown) return
    const { config, data, renderer } = this.shown
    const assemblies = data.description.assemblies
    const light = config.light ?? { sun: 0, fill: 0.1 }
    renderer.update(
      viewpoint,
      {
        world: frame.world,
        toSun: frame.toSun,
        explode: 0,
        highlight: NO_HIGHLIGHT,
        // Its parts are the inside kind, shown while a model is open (modelFile.ts): open all the way.
        cut: 1,
        visibility: assemblies.map(({ id }) => (GLASS.has(id) ? 0 : 1)),
        light: { sun: SUN_IN * frame.sunlit, fill: light.fill },
        materials: assemblies.map(({ id }) => config.materials?.[id]),
        lamps: (config.lamps ?? []).map((lamp) => placedLamp(lamp, frame.world)),
        space: { bounce: null },
      },
      assemblies.map((assembly) => assembly.explode),
    )
  }

  encodeShadows(encoder: GPUCommandEncoder): void {
    this.shown?.renderer.encodeShadow(encoder)
  }

  draw(pass: GPURenderPassEncoder): void {
    this.shown?.renderer.draw(pass)
  }
}

// A floodlight at its place in the cabin (fixed to the cockpit, which does not come apart here).
function placedLamp({ place, reach, color }: Lamp, world: mat4): Lamp {
  const at = vec3.transformMat4(vec3.create(), place, world)
  return { place: [at[0], at[1], at[2]], reach, color }
}
