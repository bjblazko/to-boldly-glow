import { mat4, vec3 } from 'gl-matrix'
import type { Viewpoint } from '../../camera/viewpoint'
import { COLUMBIA } from '../../learn/apollo/columbiaVehicle'
import { EAGLE } from '../../learn/apollo/eagleVehicle'
import { loadVehicleModel } from '../../learn/vehicle/vehicleAssets'
import type { VehicleModel } from '../../learn/vehicle/vehicleConfig'
import type { Vec3 } from '../../math/tuples'
import { loadModel, type ModelData } from '../../spacecraft/modelFile'
import { ModelRenderer, type Lamp, type ModelContext } from '../../spacecraft/modelRenderer'
import type { Craft } from './apollo11Scene'
import { dskyAt } from './dskyTimeline'
import { USED_SURFACE_WEAR } from '../../spacecraft/modelLook'

// The tour's cabins (shots.ts's cabin shots): Columbia's and Eagle's cockpits from the vehicle
// lessons (Project Apollo - NASSP's), in their craft's model frame, drawn instead of the craft's
// outside while the camera is in it. Lit by their floodlights, and by the Sun through the windows
// only (the cockpit casts its own shadows) - the glass left out, so what is outside shows.

const COCKPITS: Record<Craft, VehicleModel> = { columbia: COLUMBIA.models[2], eagle: EAGLE.models[1] }
// The panes (Eagle's own assembly; Columbia's cockpit has open windows).
const GLASS = new Set(['windows'])
// Lit as in flight, not as the lessons' film set: the Sun through the windows the main light (the
// cockpit casting its own shadows), one floodlight left on and dimmed, next to no light from all
// round - only what the sunlit panels throw back about the cabin, from the Sun's side.
const SUN_IN = 1.5
const FLOOD = 0.1
const FILL = 0.012
const SCATTER = { strength: 0.07, color: [1.0, 0.96, 0.9] as Vec3, cosRadius: 0 }
// Eagle's cabin over the Moon: the sunlit ground below it the brightest thing in sight, its light
// coming in through the two windows (forward and down) - the panels beside them seen against it.
// Lamps just outside the panes (their middles at x +-0.6, 5.2 m up, z 1.6), in the ground's grey.
const WINDOW_GLOW: Record<Craft, Vec3[]> = { eagle: [[0.65, 5.0, 2.15], [-0.65, 5.0, 2.15]], columbia: [] }
const GROUND_LIGHT = { color: [0.62, 0.6, 0.57] as Vec3, strength: 4.5, reach: 3.2 }
const NO_HIGHLIGHT = { assembly: -1, strength: 0 }
const MATTE = { shininess: 1, shine: 0 }

// Eagle's DSKY as it showed in the landing (dskyTimeline.ts): a face laid over the cockpit's own,
// glowing - its lamps and its green display give their own light.
const DSKY_FILES = 'models/eagle'
const GLOW = 1.15

interface Cockpit {
  config: VehicleModel
  data: ModelData
  renderer: ModelRenderer
}

export class CabinRenderer {
  private shown: Cockpit | null = null
  private dskyShown = false

  private constructor(
    private readonly cockpits: Record<Craft, Cockpit>,
    private readonly dsky: { data: ModelData; renderer: ModelRenderer },
  ) {}

  static async create(models: ModelContext): Promise<CabinRenderer> {
    const load = async (config: VehicleModel): Promise<Cockpit> => {
      const { data } = await loadVehicleModel(models, config)
      return { config, data, renderer: await ModelRenderer.create(models, data, config.url, { shadows: true }) }
    }
    const [columbia, eagle, dsky] = await Promise.all([load(COCKPITS.columbia), load(COCKPITS.eagle), loadModel(`${DSKY_FILES}/dsky`)])
    return new CabinRenderer({ columbia, eagle }, { data: dsky, renderer: await ModelRenderer.create(models, dsky, DSKY_FILES) })
  }

  // `world`: the craft's model frame, camera-relative metres; `sunlit`: how much of the Sun reaches
  // the craft (0 in a body's shadow).
  prepare(viewpoint: Viewpoint, frame: { craft: Craft | null; world: mat4; toSun: Vec3; sunlit: number; get: number }): void {
    this.shown = frame.craft ? this.cockpits[frame.craft] : null
    this.prepareDsky(viewpoint, frame)
    if (!this.shown) return
    const { config, data, renderer } = this.shown
    const assemblies = data.description.assemblies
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
        // In its used look mottled all over a little too (spacecraft/modelLook.ts).
        light: { sun: SUN_IN * frame.sunlit, fill: FILL, wear: data.description.edges ? USED_SURFACE_WEAR : 0 },
        materials: assemblies.map(({ id }) => config.materials?.[id]),
        lamps: [...(config.lamps ?? []).slice(0, 1).map((lamp) => placedLamp(lamp, frame.world)), ...windowGlow(frame.craft!, frame.world, frame.sunlit)],
        space: { bounce: { ...SCATTER, strength: SCATTER.strength * frame.sunlit, direction: frame.toSun } },
      },
      assemblies.map((assembly) => assembly.explode),
    )
  }

  private prepareDsky(viewpoint: Viewpoint, frame: { craft: Craft | null; world: mat4; toSun: Vec3; get: number }): void {
    const state = frame.craft === 'eagle' ? dskyAt(frame.get) : null
    this.dskyShown = state !== null
    if (!state) return
    const assemblies = this.dsky.data.description.assemblies
    const pose = { world: frame.world, toSun: frame.toSun, explode: 0, highlight: NO_HIGHLIGHT, cut: 0, visibility: assemblies.map(({ id }) => (id === state ? 1 : 0)), light: { sun: 0, fill: GLOW }, materials: assemblies.map(() => MATTE), space: { bounce: null } }
    this.dsky.renderer.update(viewpoint, pose, assemblies.map((assembly) => assembly.explode))
  }

  encodeShadows(encoder: GPUCommandEncoder): void {
    this.shown?.renderer.encodeShadow(encoder)
  }

  draw(pass: GPURenderPassEncoder): void {
    this.shown?.renderer.draw(pass)
    if (this.dskyShown) this.dsky.renderer.draw(pass)
  }
}

// The light of the sunlit ground through a cabin's windows (its strength with the Sun's on it).
function windowGlow(craft: Craft, world: mat4, sunlit: number): Lamp[] {
  return WINDOW_GLOW[craft].map((place) => {
    const at = vec3.transformMat4(vec3.create(), place, world)
    return { place: [at[0], at[1], at[2]], reach: GROUND_LIGHT.reach, color: GROUND_LIGHT.color.map((c) => c * GROUND_LIGHT.strength * sunlit) as Vec3 }
  })
}

// A floodlight at its place in the cabin (fixed to the cockpit, which does not come apart here),
// dimmed.
function placedLamp({ place, reach, color }: Lamp, world: mat4): Lamp {
  const at = vec3.transformMat4(vec3.create(), place, world)
  return { place: [at[0], at[1], at[2]], reach, color: color.map((c) => c * FLOOD) as Vec3 }
}

