import { mat4, vec3 } from 'gl-matrix'
import type { Viewpoint } from '../../camera/viewpoint'
import { actorMatrix, type ActorModel } from '../../learn/apolloRoute/closeupChoreography'
import { COLUMBIA } from '../../learn/apollo/columbiaVehicle'
import { EAGLE } from '../../learn/apollo/eagleVehicle'
import { SATURN_V } from '../../learn/apollo/saturnVVehicle'
import { loadVehicleModel, type LoadedModel } from '../../learn/vehicle/vehicleAssets'
import type { VehicleModel } from '../../learn/vehicle/vehicleConfig'
import type { Vec3 } from '../../math/tuples'
import { hingeMatrix } from '../../spacecraft/modelHinge'
import { materialFor } from '../../spacecraft/modelScene'
import { ModelRenderer, type Blend, type Lamp, type Material, type ModelContext, type Relief } from '../../spacecraft/modelRenderer'
import type { ShadowCaster } from '../../spacecraft/modelShadow'
import type { RegionMaps } from './moonRegionRenderer'
import type { Apollo11Scene } from './apollo11Scene'
import { CRAFT_DEPTH, craftViewpoint, squeezedProjection, sunlit } from './craftPass'
import { lunarGround, type Site } from './lunarGround'
import { withBoulders } from './boulders'
import { boulderField, craterField } from './craterField'
import { terrainBlendZone, terrainHeight, tileCircle, tranquilityTerrain } from './tranquilityTerrain'
import { flattenOnto, groundAt, heightOver, heightOverPlane, loadTerrain, TERRAIN_FILES, type Ground } from './siteGround'
import { DROPPED_SLOTS, placed, plumeLamp, plumesAt, type Placed, type Slot } from './craftPlacement'
import { craftAt } from './craftChoreography'
import { EnginePlumes } from './enginePlume'
import { puffsAt } from './rcsPuffs'
import { EvaRenderer } from './evaRenderer'
import { CabinRenderer } from './cabinRenderer'
import type { Craft } from './apollo11Scene'
import { bounceFrom, EARTH_LIGHT, filmBounce, filmLight, keyLight, MOON_LIGHT, SPACE_FILL, type BodyLight } from './spaceLight'
import { LaunchPadRenderer } from './launchPadRenderer'

// The craft on the GPU - the vehicle lessons' outside models (shared with them) - placed each frame
// where the reconstruction has them, turned as they flew, lit by the Sun unless Earth or the Moon is
// in the way, and drawn in the metre pass (craftPass.ts).

// The adapter's panels: a model of their own beside the Saturn V's, on its textures.
const SLA_PANELS: VehicleModel = { ...SATURN_V.models[0], name: 'slaPanels' }
const MODELS: Record<ActorModel, VehicleModel> = { saturnV: SATURN_V.models[0], csm: COLUMBIA.models[0], lm: EAGLE.models[0], sla: SLA_PANELS }
const NO_HIGHLIGHT = { assembly: -1, strength: 0 }
const SUN_STRENGTH = 1.15
// Shot as a film: the Saturn V's white paint with a broad sheen, so the Sun lays a bright band
// along each stage's curve (the vehicle lessons keep it nearly matte, in their soft light).
// The Saturn V's relief (the data pipeline's saturnVRelief: stringers, seams, the tunnel), for
// light raking across its stages; how strongly it tilts the light.
const SATURN_V_RELIEF = 'saturnV-relief.png'
const FILM_BUMP: Partial<Record<ActorModel, number>> = { saturnV: 6 }
// The craft long enough for the Sun along their length to light them flat (spaceLight.ts's keyLight);
// their models' length runs along +Y.
const LONG_CRAFT = new Set<ActorModel>(['saturnV', 'csm'])
const lengthOf = (world: mat4): Vec3 => {
  const length = Math.hypot(world[4], world[5], world[6]) || 1
  return [world[4] / length, world[5] / length, world[6] / length]
}
// The metre pass has the camera at its origin: from a placed craft toward it.
const towardCamera = (world: mat4): Vec3 => {
  const length = Math.hypot(world[12], world[13], world[14]) || 1
  return [-world[12] / length, -world[13] / length, -world[14] / length]
}
const FILM_MATERIALS: Partial<Record<ActorModel, Readonly<Record<string, Material>>>> = {
  saturnV: { '*': { shininess: 40, shine: 0.45 } },
  sla: { '*': { shininess: 40, shine: 0.45 } },
}
const GROUND_MATERIAL = { shininess: 4, shine: 0.02 }
// The terrain's shadow map (texels a side) covers this much round the site (m): some 17 cm a texel
// seen from afar, and with the camera on the ground near the site (within SHADOW_NEAR_M), a few
// centimetres - sharp enough for the moonwalkers' shadows (the boulders further out then cast none).
const TERRAIN_SHADOW_SIZE = 4096
const SHADOW_FOCUS_M = 350
const SHADOW_NEAR_FOCUS_M = 110
const SHADOW_NEAR_M = 160
const CABIN_PLANES = { near: 0.03, far: 6 }
const CABIN_DEPTH = 0.0005

export interface SceneLight {
  toSun: Vec3
  // Near the ground the sky's light from all round (0 in space).
  daylight: number
  // The burning engines' light on the craft.
  lamps: Lamp[]
  shadows: { centreKm: Vec3; radiusKm: number }[]
  bodies: BodyLight[]
}

// The metre pass's planes for what it draws (each as a sphere, camera-relative metres): the near one
// halfway to the nearest hull, the far one past the farthest - so the depth buffer's steps fall
// where the craft are; with the ground, out to its horizon; and out to `reachM` (the launch pad's).
export function metrePlanes(spheres: { centre: Vec3; radius: number }[], groundM: number | null, reachM = 0): { near: number; far: number } {
  const gaps = spheres.map(({ centre, radius }) => Math.hypot(...centre) - radius)
  const reach = spheres.map(({ centre, radius }) => Math.hypot(...centre) + radius)
  // Halfway to the nearest hull - and with the ground drawn, half the camera's height over it.
  const near = Math.max(0.05, Math.min(Math.min(Infinity, ...gaps) * 0.5, groundM === null ? Infinity : Math.max(0.1, groundM * 0.5)))
  return { near, far: Math.max(near * 100, ...reach.map((r) => r * 1.5), groundM === null ? 0 : 60_000, reachM) }
}

export class Apollo11CraftRenderer {
  private loaded: Partial<Record<Slot, LoadedModel>> | null = null
  private plumes: EnginePlumes | null = null
  // Tranquility Base's terrain (drawn with the ground, casting its own shadows).
  private terrain: LoadedModel | null = null
  // The region's relief the ground cap is shaded with (null: its fine detail made up).
  private capRelief: Relief | null = null
  // Where the terrain hands over to the cap (with the region's maps only).
  private terrainBlend: Blend | null = null
  private terrainShown = false
  // The terrain's height round the site (for cameras standing on it), once loaded.
  groundHeight: ((east: number, north: number) => number | null) | null = null
  // Eagle and the descent stage once more, laid flat along the sunlight onto the ground: their
  // shadows (the terrain's own shadow map holds only its own).
  private shadows: [ModelRenderer, ModelRenderer] | null = null
  private shadowsShown: number[] = []
  private craftCasters: ShadowCaster[] = []
  private plumesShown = false
  private shown: Slot[] = []
  // The moonwalk on the terrain (evaRenderer.ts), and whether it is drawn this frame.
  private eva: EvaRenderer | null = null
  // The cockpits, for a camera in one (cabinRenderer.ts).
  private cabin: CabinRenderer | null = null
  private evaShown = false
  // Pad 39A and the mobile launcher, while the Saturn V is on it and climbing away.
  private readonly pad: LaunchPadRenderer

  constructor(private readonly models: ModelContext) {
    this.pad = new LaunchPadRenderer(models)
  }

  // The vehicle lessons' models, each with renderers of its own that cast the Sun's shadows (Eagle on
  // its own and the descent stage left behind are two more of the LM), and the ground at the site.
  // `maps`: the Moon region's, to lay the ground cap with (none: the whole Moon's map on it).
  async load(site: Site, maps: RegionMaps | null = null): Promise<void> {
    if (this.loaded) return
    const own = async (model: ActorModel): Promise<LoadedModel> => {
      const { data } = await loadVehicleModel(this.models, MODELS[model])
      const relief = model === 'saturnV' ? await this.models.textures.loadData(`${MODELS.saturnV.url}/${SATURN_V_RELIEF}`) : undefined
      return { model: data.description, data, renderer: await ModelRenderer.create(this.models, data, MODELS[model].url, { shadows: true, detail: relief }) }
    }
    const [saturnV, csm, lm, sla, eagle, siteStage, ...dropped] = await Promise.all([own('saturnV'), own('csm'), own('lm'), own('sla'), own('lm'), own('lm'), ...DROPPED_SLOTS.map(() => own('saturnV'))])
    const [ground] = await Promise.all([this.loadGround(site, maps), this.pad.load()])
    this.shadows = [await ModelRenderer.create(this.models, lm.data, MODELS.lm.url), await ModelRenderer.create(this.models, lm.data, MODELS.lm.url)]
    this.plumes = await EnginePlumes.create(this.models.device, this.models.format)
    this.cabin = await CabinRenderer.create(this.models)
    this.loaded = { saturnV, csm, lm, sla, eagle, site: siteStage, ground, ...Object.fromEntries(DROPPED_SLOTS.map((slot, i) => [slot, dropped[i]])) }
  }

  // The ground round the site: the cap - laid with the region's maps and relief where they loaded,
  // else the whole Moon's map and the regolith's detail tile - and (if its files load) the terrain,
  // its height for cameras standing on it and the boulders on it, with the regolith's detail tile.
  private async loadGround(site: Site, maps: RegionMaps | null): Promise<LoadedModel> {
    const tile = await loadTerrain()
    const hole = tile ? tileCircle(tile.tile) : undefined
    const detail = await this.models.textures.loadColor(`${TERRAIN_FILES}/regolith-detail.png`)
    if (tile) await this.loadTerrain(site, tile, { detail, maps })
    this.capRelief = maps?.relief ?? null
    const groundData = maps ? lunarGround(site, 'moon-region.jpg', hole, maps.relief.bounds) : lunarGround(site, 'moon.jpg', hole)
    const options = maps ? { region: { relief: maps.detail, heights: maps.heights, colour: maps.colour }, colour: maps.colour } : { detail }
    return { model: groundData.description, data: groundData, renderer: await ModelRenderer.create(this.models, groundData, 'textures', options) }
  }

  // The terrain, its height for cameras on it, where it hands over to the cap, and the moonwalk on it.
  private async loadTerrain(site: Site, tile: NonNullable<Awaited<ReturnType<typeof loadTerrain>>>, { detail, maps }: { detail: GPUTexture; maps: RegionMaps | null }): Promise<void> {
    this.groundHeight = terrainHeight(tile.tile, tile.raw, site)
    const terrainData = withBoulders(tranquilityTerrain(tile.tile, tile.raw, site), boulderField(craterField()), { ...site, heightAt: this.groundHeight, bounds: tile.tile.bounds })
    const region = maps ? { relief: maps.detail, heights: maps.heights, colour: maps.colour } : undefined
    this.terrain = { model: terrainData.description, data: terrainData, renderer: await ModelRenderer.create(this.models, terrainData, TERRAIN_FILES, { shadows: true, shadowSize: TERRAIN_SHADOW_SIZE, detail, region }) }
    this.terrainBlend = maps ? terrainBlendZone(tile.tile, site) : null
    this.eva = await EvaRenderer.create(this.models, site, this.groundHeight, this.terrain.renderer)
  }

  // Before the scene's pass: the Sun's shadow maps of the craft shown.
  encodeShadows(encoder: GPUCommandEncoder): void {
    if (!this.loaded) return
    for (const slot of this.shown) this.rendererOf(slot)?.encodeShadow(encoder)
    if (this.terrainShown) this.terrain?.renderer.encodeShadow(encoder)
    this.encodeSurroundShadows(encoder)
  }

  // The figures on the Moon, the pad, the cabin.
  private encodeSurroundShadows(encoder: GPUCommandEncoder): void {
    if (this.evaShown) this.eva?.encodeShadows(encoder)
    this.pad.encodeShadows(encoder)
    this.cabin?.encodeShadows(encoder)
  }

  private rendererOf(slot: Slot): ModelRenderer | undefined {
    return this.loaded?.[slot]?.renderer
  }

  // `camera.km`: the camera relative to the scene's origin; `inside`: the craft whose cabin it is in.
  prepare(world: Viewpoint, scene: Apollo11Scene, camera: { km: Vec3; fov: number; lensShift: { x: number; y: number }; inside?: Craft | null }): void {
    this.shown = []
    this.terrainShown = false
    if (!this.loaded) return
    const items = placed(scene, craftAt(scene.get), camera.km)
    const ground = groundAt(scene, camera.km)
    const outside = items.filter((item) => !isCabinOf(item, camera.inside) && this.loaded![item.slot])
    const planes = metrePlanes(outside.map((item) => this.sphereOf(item)), ground ? heightOver(ground) : null, this.pad.reachM(scene, camera.km))
    const [viewpoint, cabinView] = views(world, camera, planes)
    const light = this.preparePlumes(viewpoint, scene, camera.km)
    for (const item of outside) this.prepareOne(viewpoint, item, light, camera.km)
    this.prepareCabin(cabinView, items.find((item) => isCabinOf(item, camera.inside)), light, { ...camera, get: scene.get })
    if (ground) this.prepareGround(viewpoint, ground.world, scene.toSun)
    this.prepareOnGround(viewpoint, { items, ground, scene })
    this.pad.prepare(viewpoint, scene, camera.km, light)
  }

  // What is on the ground round the site and its shadows: Eagle's, the moonwalk's.
  private prepareOnGround(viewpoint: Viewpoint, { items, ground, scene }: { items: Placed[]; ground: Ground | null; scene: Apollo11Scene }): void {
    this.craftCasters = []
    this.prepareShadows(viewpoint, items, ground, scene.toSun)
    this.prepareEva(viewpoint, items, ground, scene)
    if (this.terrainShown) this.terrain?.renderer.castShadows([...this.craftCasters, ...(this.evaShown ? this.eva!.casters() : [])])
  }

  // The cockpit the camera is in (none: not in one).
  private prepareCabin(viewpoint: Viewpoint, item: Placed | undefined, light: SceneLight, camera: { km: Vec3; inside?: Craft | null; get: number }): void {
    const world = item ? mat4.multiply(mat4.create(), item.world, actorMatrix(item.actor)) : mat4.create()
    const at: Vec3 = [world[12] / 1000 + camera.km[0], world[13] / 1000 + camera.km[1], world[14] / 1000 + camera.km[2]]
    this.cabin?.prepare(viewpoint, { craft: item ? (camera.inside ?? null) : null, world, toSun: light.toSun, sunlit: sunlit(at, light.shadows, light.toSun), get: camera.get })
  }

  // The moonwalk round the site, while the ground is drawn (Eagle's frame for its ladder).
  private prepareEva(viewpoint: Viewpoint, items: Placed[], ground: Ground | null, scene: Apollo11Scene): void {
    this.evaShown = ground !== null && this.eva !== null
    if (!ground || !this.eva) return
    const eagle = items.find((item) => item.slot === 'eagle')
    this.eva.prepare(viewpoint, { get: scene.get, ground, eagle: eagle ? mat4.multiply(mat4.create(), eagle.world, actorMatrix(eagle.actor)) : null, toSun: scene.toSun, shadowFocus: this.shadowFocus(ground.world) })
  }

  // The burning engines' plumes, and the light on the craft: the Sun (and the bodies in its way),
  // the light the bodies throw back, the engines' own.
  private preparePlumes(viewpoint: Viewpoint, scene: Apollo11Scene, cameraKm: Vec3): SceneLight {
    const plumes = plumesAt(scene, cameraKm)
    const shown = [...plumes, ...puffsAt(scene, cameraKm)]
    this.plumes?.update(viewpoint, shown)
    this.plumesShown = shown.length > 0
    const [earthKm, moonKm] = [scene.earthKm(), scene.moonKm()]
    const climb = scene.ascent()
    return {
      toSun: scene.toSun,
      daylight: climb ? DAYLIGHT_FILL * Math.max(0, 1 - climb.heightKm / DAYLIGHT_UP_TO_KM) : 0,
      lamps: plumes.map(plumeLamp),
      shadows: [{ centreKm: earthKm, radiusKm: 6378 }, { centreKm: moonKm, radiusKm: 1737.4 }],
      bodies: [{ ...EARTH_LIGHT, centreKm: earthKm }, { ...MOON_LIGHT, centreKm: moonKm }],
    }
  }

  // An item's bounds as a sphere, camera-relative (metres).
  // The launch's smoke, after everything else (soft: it reads the scene's depth).
  drawsSoft(): boolean {
    return this.pad.drawsExhaust()
  }

  drawSoft(pass: GPURenderPassEncoder, depth: GPUTextureView): void {
    this.pad.drawExhaust(pass, depth)
  }

  private sphereOf({ slot, actor, world }: Placed): { centre: Vec3; radius: number } {
    const { min, max } = this.loaded![slot]!.model.bounds
    const middle = vec3.transformMat4(vec3.create(), [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2], mat4.multiply(mat4.create(), world, actorMatrix(actor)))
    return { centre: [middle[0], middle[1], middle[2]], radius: Math.hypot(max[0] - min[0], max[1] - min[1], max[2] - min[2]) / 2 }
  }

  private prepareOne(viewpoint: Viewpoint, { slot, actor, world }: Placed, light: SceneLight, cameraKm: Vec3): void {
    const { renderer, model: description } = this.loaded![slot]!
    const config = MODELS[actor.model]
    const at: Vec3 = [world[12] / 1000 + cameraKm[0], world[13] / 1000 + cameraKm[1], world[14] / 1000 + cameraKm[2]]
    const placed = mat4.multiply(mat4.create(), world, actorMatrix(actor))
    renderer.update(
      viewpoint,
      {
        world: placed,
        toSun: LONG_CRAFT.has(actor.model) ? keyLight(light.toSun, lengthOf(placed), towardCamera(placed)) : light.toSun,
        explode: actor.explode,
        bump: FILM_BUMP[actor.model],
        highlight: NO_HIGHLIGHT,
        cut: 0,
        visibility: description.assemblies.map((assembly) => actor.visibility[assembly.id] ?? 1),
        // In a body's shadow day for night, so the craft keeps its shape (a film's cheat).
        light: withDaylight(filmLight(sunlit(at, light.shadows, light.toSun)), light.daylight),
        materials: description.assemblies.map((assembly) => materialFor(FILM_MATERIALS[actor.model] ?? config.materials, assembly.id)),
        hinges: description.assemblies.map((assembly) => hingeMatrix(assembly.hinge, actor.fold)),
        space: { bounce: filmBounce(bounceFrom(at, light.bodies, light.toSun)) },
        lamps: light.lamps,
      },
      description.assemblies.map((assembly) => assembly.explode),
    )
    this.shown.push(slot)
  }

  // Eagle's and the descent stage's shadows on the ground round the site - while near it and the Sun
  // is up: cast into the terrain's own shadow map (so they lie on its slopes and in its craters), or
  // without the terrain each drawn black, flattened along the sunlight onto the site's level.
  private prepareShadows(viewpoint: Viewpoint, items: Placed[], ground: Ground | null, toSun: Vec3): void {
    this.shadowsShown = []
    if (!ground || !this.shadows) return
    const onGround = items.filter((item) => (item.slot === 'eagle' || item.slot === 'site') && Math.abs(heightOverPlane(item.world, ground)) < 300)
    if (this.terrainShown) {
      this.craftCasters = onGround.slice(0, 2).map((item) => this.casterOf(item))
      return
    }
    onGround.slice(0, 2).forEach((item, i) => {
      const flatten = flattenOnto(ground, toSun)
      if (!flatten) return
      const { model } = this.loaded![item.slot]!
      const world = mat4.multiply(mat4.create(), flatten, mat4.multiply(mat4.create(), item.world, actorMatrix(item.actor)))
      const hinges = model.assemblies.map((assembly) => hingeMatrix(assembly.hinge, item.actor.fold))
      this.shadows![i].update(viewpoint, { world, toSun, explode: item.actor.explode, highlight: NO_HIGHLIGHT, cut: 0, visibility: model.assemblies.map((assembly) => item.actor.visibility[assembly.id] ?? 1), light: { sun: 0, fill: 0 }, hinges }, model.assemblies.map((assembly) => assembly.explode))
      this.shadowsShown.push(i)
    })
  }

  // Where the terrain's shadow map is spent: round the site, closer in with the camera near it.
  private shadowFocus(world: mat4): { centre: Vec3; radius: number } {
    const near = Math.hypot(world[12], world[13], world[14]) < SHADOW_NEAR_M
    return { centre: [world[12], world[13], world[14]], radius: near ? SHADOW_NEAR_FOCUS_M : SHADOW_FOCUS_M }
  }

  // A craft as a caster of shadows: where it is, its legs folded as they are, what is not there away.
  private casterOf(item: Placed): ShadowCaster {
    const { model, renderer } = this.loaded![item.slot]!
    const world = mat4.multiply(mat4.create(), item.world, actorMatrix(item.actor))
    const hinges = model.assemblies.map((assembly) => hingeMatrix(assembly.hinge, item.actor.fold))
    const offsets = model.assemblies.map((assembly): Vec3 => ((item.actor.visibility[assembly.id] ?? 1) > 0.5 ? [0, 0, 0] : [0, -1e5, 0]))
    return { mesh: renderer.shadowMesh, world, hinges, offsets }
  }

  private prepareGround(viewpoint: Viewpoint, world: mat4, toSun: Vec3): void {
    // In space light, its fine detail made up; the terrain casting the Sun's shadows in its craters.
    const pose = { world, toSun, explode: 0, highlight: NO_HIGHLIGHT, cut: 0, light: { sun: SUN_STRENGTH, fill: SPACE_FILL }, materials: [GROUND_MATERIAL], space: { bounce: null, regolith: true } }
    const cap = this.capRelief ? { ...pose, space: { bounce: null, relief: this.capRelief } } : pose
    this.loaded!.ground!.renderer.update(viewpoint, cap, [[0, 0, 0]])
    this.shown.push('ground')
    // Its shadow map spent on the ground round the site, sharp enough for the boulders' shadows.
    // Handing over to the cap's look toward its edge, where the cap has the region's maps.
    const terrain = this.capRelief && this.terrainBlend ? { ...pose, space: { bounce: null, regolith: true, relief: this.capRelief, blend: this.terrainBlend } } : pose
    this.terrain?.renderer.update(viewpoint, { ...terrain, shadowFocus: this.shadowFocus(world) }, [[0, 0, 0]])
    this.terrainShown = this.terrain !== null
  }

  // The terrain and the shadows on it.
  private drawGroundExtras(pass: GPURenderPassEncoder): void {
    if (this.terrainShown) this.terrain?.renderer.draw(pass)
    for (const i of this.shadowsShown) this.shadows?.[i].draw(pass)
    if (this.evaShown) this.eva?.draw(pass)
  }

  draw(pass: GPURenderPassEncoder): void {
    if (!this.loaded) return
    this.cabin?.draw(pass)
    this.pad.draw(pass)
    for (const slot of this.shown) this.loaded[slot]?.renderer.draw(pass)
    this.drawGroundExtras(pass)
    if (this.plumesShown) this.plumes?.draw(pass)
  }
}

// Near the ground the sky lights the shadowed side from all round, fading out with height.
const DAYLIGHT_FILL = 0.2
const DAYLIGHT_UP_TO_KM = 40
export function withDaylight(light: { sun: number; fill: number }, daylight: number): { sun: number; fill: number } {
  return { ...light, fill: light.fill + daylight }
}

// The craft's outside the camera is inside of: Columbia's (the CSM), or Eagle's while it flies on
// its own.
function isCabinOf(item: Placed, inside: Craft | null | undefined): boolean {
  return (inside === 'columbia' && item.slot === 'csm') || (inside === 'eagle' && item.slot === 'eagle')
}

// The metre pass's views: of what is outside, and of the cabin the camera may be in. A cabin's walls,
// a hand's breadth away, get the front of the depth buffer's sliver to themselves; what is outside
// its windows keeps its own planes behind them (one range from centimetres to the horizon would
// leave the far ground no depth to tell its parts apart).
function views(world: Viewpoint, camera: { fov: number; lensShift: { x: number; y: number }; inside?: Craft | null }, planes: { near: number; far: number }): [Viewpoint, Viewpoint] {
  const lens = { fov: camera.fov, aspect: world.pixels.width / Math.max(1, world.pixels.height), lensShift: camera.lensShift }
  const outside = squeezedProjection({ ...lens, ...planes, depth: camera.inside ? [CABIN_DEPTH, CRAFT_DEPTH] : undefined })
  return [craftViewpoint(world, outside), craftViewpoint(world, squeezedProjection({ ...lens, ...CABIN_PLANES, depth: [0, CABIN_DEPTH] }))]
}
