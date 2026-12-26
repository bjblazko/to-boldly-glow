import { mat4 } from 'gl-matrix'
import type { Viewpoint } from '../../camera/viewpoint'
import type { Vec3 } from '../../math/tuples'
import { loadModel, type ModelData } from '../../spacecraft/modelFile'
import { ModelRenderer, type ModelContext, type ModelPose } from '../../spacecraft/modelRenderer'
import type { ShadowCaster } from '../../spacecraft/modelShadow'
import { footprintModel, groupTimes } from './evaFootprints'
import { figurePose } from './evaMotion'
import { boneFolds } from './evaSkeleton'
import { PART_OF, type ItemPart } from './evaItemMotion'
import { itemPoses, type ItemPlaces } from './evaItemPose'
import { CREW, crewAt, ITEM_PLACES, type CrewState, type EvaItem } from './evaTimeline'
import type { Site } from './lunarGround'
import type { Ground } from './siteGround'
import { placeOnSite, withAssembliesPlaced } from './sitePlace'
import { SPACE_FILL } from './spaceLight'

// The moonwalk on the GPU (evaTimeline.ts): the things set up and the boot prints on the ground
// round the site (drawn in the ground's frame, as the terrain), Armstrong and Aldrin on the ground or
// on Eagle's ladder - their bones moved as they go (evaMotion.ts, evaSkeleton.ts) - and the shadows of them all cast on the ground (the terrain's shadow map) - as Eagle's.

const EVA_FILES = 'models/eva'
// The Sun as on the craft (apollo11CraftRenderer.ts); the sunlit ground below throws some of it
// back up onto the suits' shaded sides.
const SUN = 1.15
const GROUND_BOUNCE = { strength: 0.22, color: [0.62, 0.6, 0.57] as Vec3, cosRadius: 0 }
const SUIT = { shininess: 6, shine: 0.05 }
const ITEM = { shininess: 24, shine: 0.3 }
const NO_HIGHLIGHT = { assembly: -1, strength: 0 }
// Eagle's ladder (its model's metres, +Z its ladder side): the rungs' line down the front leg, and
// the footpad's top.
const ladderZ = (height: number) => 4.0 - 0.53 * (height - 1)
const PAD_TOP: Vec3 = [0, 0.22, 4.45]

interface Drawn {
  data: ModelData
  renderer: ModelRenderer
  // Whether it casts its shadow (into the terrain's map; its own for the shadows on itself).
  casts: boolean
}

export interface EvaFrame {
  get: number
  ground: Ground
  // Eagle's model frame, camera-relative metres (while it stands at the site).
  eagle: mat4 | null
  toSun: Vec3
  // Where the terrain's shadow map is spent (the prints are shaded by it).
  shadowFocus?: { centre: Vec3; radius: number }
}

// Faster than this (mission seconds a second) the walking is a time-lapse: the legs go at a walk's
// pace in the seconds seen, not whirring at the mission's. Up to it (the moonwalk's takes, at most
// four times real time) they keep to the ground gone over, so the feet do not slide.
const LAPSE = 5

export class EvaRenderer {
  private shown: { drawn: Drawn; caster: ShadowCaster | null }[] = []
  private clock = { get: NaN, seen: 0, rate: 1 }

  private readonly items: Drawn
  private readonly prints: Drawn
  private readonly crew: Drawn[]
  private readonly printTimes = groupTimes()

  private constructor(
    private readonly site: Site,
    private readonly heightAt: (east: number, north: number) => number | null,
    drawn: { items: Drawn; prints: Drawn; crew: Drawn[] },
  ) {
    ;({ items: this.items, prints: this.prints, crew: this.crew } = drawn)
  }

  // `terrain`: the ground whose shadow map they cast into and the prints are shaded by.
  static async create(models: ModelContext, site: Site, heightAt: (east: number, north: number) => number | null, terrain: ModelRenderer): Promise<EvaRenderer> {
    const [figure, items] = await Promise.all([loadModel(`${EVA_FILES}/astronaut`), loadModel(`${EVA_FILES}/items`)])
    const frames = items.description.assemblies.map(({ id }) => itemFrame(site, PART_OF[id as ItemPart], heightAt))
    const drawn = async (data: ModelData, casts: boolean): Promise<Drawn> => ({
      data,
      renderer: await ModelRenderer.create(models, data, EVA_FILES, casts ? { shadows: true } : { shadowFrom: terrain }),
      casts,
    })
    const crew = await Promise.all(CREW.map(() => drawn(figure, true)))
    return new EvaRenderer(site, heightAt, { items: await drawn(withAssembliesPlaced(items, frames), true), prints: await drawn(footprintModel(site, heightAt), false), crew })
  }

  prepare(viewpoint: Viewpoint, frame: EvaFrame): void {
    this.shown = []
    this.tick(frame.get)
    const items = itemPoses(this.items.data.description.assemblies.map(({ id }) => id), frame.get, this.places)
    if (items.visibility.some((shown) => shown > 0)) this.show(viewpoint, frame, this.items, { world: frame.ground.world, visibility: items.visibility, material: ITEM, hinges: items.folds })
    const groups = this.printTimes.map((time) => (frame.get >= time ? 1 : 0))
    if (groups.some((group) => group > 0)) this.show(viewpoint, frame, this.prints, { world: frame.ground.world, visibility: groups, material: ITEM })
    CREW.forEach((crew, i) => {
      const state = crewAt(crew, frame.get)
      const world = state ? this.crewWorld(state, frame) : null
      if (!state || !world) return
      const assemblies = this.crew[i].data.description.assemblies
      this.show(viewpoint, frame, this.crew[i], { world, visibility: assemblies.map(() => 1), material: SUIT, hinges: boneFolds(figurePose(this.paced(state), frame.get, i), assemblies) })
    })
  }

  // How fast the mission's time goes by, from frame to frame (wall-clock seconds seen).
  private tick(get: number): void {
    const now = performance.now() / 1000
    const wall = now - (this.clock.seen || now)
    if (wall > 0 && wall < 0.5 && Number.isFinite(this.clock.get)) this.clock.rate += (Math.abs(get - this.clock.get) / wall - this.clock.rate) * 0.2
    this.clock = { get, seen: now, rate: this.clock.rate }
  }

  // Walking in a time-lapse: the stride by the seconds seen, at a metre a second.
  private paced(state: CrewState): CrewState {
    if (!state.gait || this.clock.rate <= LAPSE) return state
    return { ...state, gait: { ...state.gait, travelled: this.clock.seen } }
  }

  // Where the things stand and who carries them (evaItemPose.ts).
  private readonly places: ItemPlaces = {
    frame: (part) => itemFrame(this.site, PART_OF[part], this.heightAt),
    crewPlace: (crew, get) => {
      const state = crewAt(crew, get)
      return state ? this.onGround(state) : null
    },
  }

  // A crew member's place on the ground (the ground's frame), or null off it.
  private onGround(state: CrewState): mat4 | null {
    if (!('east' in state)) return null
    return placeOnSite(this.site, { east: state.east, north: state.north, height: this.heightAt(state.east, state.north) ?? 0, facing: state.facing })
  }

  private crewWorld(state: CrewState, frame: EvaFrame): mat4 | null {
    const place = this.onGround(state)
    if (place) return mat4.multiply(mat4.create(), frame.ground.world, place)
    if (!frame.eagle) return null
    if ('pad' in state) return mat4.translate(mat4.create(), frame.eagle, PAD_TOP)
    if (!('ladder' in state)) return null
    // Facing the ladder, the toes on its rungs.
    const onLadder = mat4.translate(mat4.create(), frame.eagle, [0, state.ladder, ladderZ(state.ladder) + 0.18])
    return mat4.rotateY(onLadder, onLadder, Math.PI)
  }

  private show(viewpoint: Viewpoint, frame: EvaFrame, drawn: Drawn, { world, visibility, material, hinges }: { world: mat4; visibility: number[]; material: { shininess: number; shine: number }; hinges?: Float32Array[] }): void {
    const assemblies = drawn.data.description.assemblies
    const offsets = assemblies.map((assembly) => assembly.explode)
    // The light the ground throws back up onto what stands on it (not onto the prints in it).
    const bounce = drawn.casts ? { ...GROUND_BOUNCE, direction: frame.ground.up } : null
    const focus = drawn.casts ? {} : { shadowFocus: frame.shadowFocus }
    const pose: ModelPose = { world, toSun: frame.toSun, explode: 0, highlight: NO_HIGHLIGHT, cut: 0, visibility, light: { sun: SUN, fill: SPACE_FILL }, materials: assemblies.map(() => material), space: { bounce }, hinges, ...focus }
    drawn.renderer.update(viewpoint, pose, offsets)
    // What is not there cast far away.
    const caster = drawn.casts ? { mesh: drawn.renderer.shadowMesh, world, hinges, offsets: visibility.map((shown): Vec3 => (shown > 0.5 ? [0, 0, 0] : [0, -1e5, 0])) } : null
    this.shown.push({ drawn, caster })
  }

  // Their shadows on the ground, for the terrain's shadow map.
  casters(): ShadowCaster[] {
    return this.shown.flatMap(({ caster }) => (caster ? [caster] : []))
  }

  encodeShadows(encoder: GPUCommandEncoder): void {
    for (const { drawn } of this.shown) if (drawn.casts) drawn.renderer.encodeShadow(encoder)
  }

  draw(pass: GPURenderPassEncoder): void {
    for (const { drawn } of this.shown) drawn.renderer.draw(pass)
  }
}

function itemFrame(site: Site, item: EvaItem, heightAt: (east: number, north: number) => number | null): mat4 {
  const { east, north, facing } = ITEM_PLACES[item]
  return placeOnSite(site, { east, north, height: heightAt(east, north) ?? 0, facing })
}
