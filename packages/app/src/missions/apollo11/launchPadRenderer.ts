import { mat4 } from 'gl-matrix'
import type { Viewpoint } from '../../camera/viewpoint'
import { LAUNCHER } from '../../learn/apollo/launcherVehicle'
import { loadVehicleModel } from '../../learn/vehicle/vehicleAssets'
import type { Vec3 } from '../../math/tuples'
import { hingeMatrix } from '../../spacecraft/modelHinge'
import { materialFor } from '../../spacecraft/modelScene'
import { ModelRenderer, type ModelContext } from '../../spacecraft/modelRenderer'
import type { ModelDescription } from '../../spacecraft/modelFile'
import type { Apollo11Scene } from './apollo11Scene'
import type { SceneLight } from './apollo11CraftRenderer'
import { withDaylight } from './apollo11CraftRenderer'
import { filmLight } from './spaceLight'
import { ORBIT_INSERTION } from './launchCast'
import { DECK, withPad } from './launchPad'
import { withCraneAside } from './launchCrane'
import { withHoodsHinged } from './launchHoldDown'
import { exhaustAt } from './launchExhaust'
import { LaunchExhaustRenderer } from './launchExhaustRenderer'
import { LAUNCHER_BOTTOM_M, padFrame } from './launchSite'

// Pad 39A with the mobile launcher on it (the launcher lesson's model, NASSP's - its own Saturn V
// hidden: the tour's flies) and the ground under it (launchPad.ts), in the metre pass: its arms
// swinging back as they did - the S-IC intertank arm at 16.2 s before the launch, the tail service
// masts and the other arms at liftoff (the launch vehicle report; how fast they swung APPROX).
// The Sun casts their shadows on the pad, the hidden rocket's too, lifted as the real one rises.

const URL = 'data/apollo11'
const NO_HIGHLIGHT = { assembly: -1, strength: 0 }
// Drawn while the camera is within this of the pad (km).
const NEAR_KM = 80
// The exhaust's clouds' farthest from the pad (m), with the wind's drift over their life.
const CLOUDS_REACH_M = 700
const SHADOW_RADIUS_M = 170
// How weathered the launcher and the pad look (modelShader's wear, at a craft's 1 barely there).
const PAD_WEAR = 3.2
// The clouds' brightness in the Sun (the craft's key light).
const EXHAUST_LIGHT = 1.0
const smooth = (get: number, from: number, to: number) => {
  const u = Math.min(1, Math.max(0, (get - from) / (to - from)))
  return u * u * (3 - 2 * u)
}

// Started at full speed and slowing to a stop: an arm thrown back by its own weight and cylinders.
const thrown = (get: number, from: number, to: number) => {
  const u = Math.min(1, Math.max(0, (get - from) / (to - from)))
  return 1 - (1 - u) * (1 - u)
}

// How far each folding part has swung back at a mission time (1: as at liftoff and after). The
// service arms go at the liftoff signal, fast: their long arms to the third stage sweep within 5 m
// of the rocket's axis halfway round, where the wider second stage comes up a few seconds later.
function fold(id: string, get: number): number {
  if (id === 'intertankArm') return smooth(get, -16.2, -10)
  if (id.startsWith('mast')) return smooth(get, 0.63, 2.5)
  if (id.startsWith('cover')) return smooth(get, 2.5, 4)
  if (id === 'serviceArms' || id === 'damperArm') return thrown(get, 0.3, 2.8)
  // The hold-down arms' hoods let go at the release and fly back.
  if (id.startsWith('hood')) return thrown(get, 0.3, 0.9)
  return 1
}

interface Imagery {
  mount: [number, number]
  pictures: { name: string; side?: number }[]
}

export class LaunchPadRenderer {
  private renderer: ModelRenderer | null = null
  private description: ModelDescription | null = null
  private shown = false
  private exhaust: LaunchExhaustRenderer | null = null

  constructor(private readonly models: ModelContext) {}

  async load(): Promise<void> {
    if (this.renderer) return
    try {
      const imagery = (await fetch(`${URL}/launch-imagery.json`).then((r) => r.json())) as Imagery
      const side = imagery.pictures.find((p) => p.name === 'pad')!.side!
      const uv = (east: number, north: number): [number, number] => [(imagery.mount[0] + east) / side + 0.5, 0.5 - (imagery.mount[1] + north) / side]
      const config = LAUNCHER.models[0]
      const { data } = await loadVehicleModel(this.models, config)
      const merged = withPad(withHoodsHinged(withCraneAside(data)), uv, `../../${URL}/launch-pad.jpg`)
      this.description = merged.description
      this.renderer = await ModelRenderer.create(this.models, merged, config.url, { shadows: true })
      this.exhaust = await LaunchExhaustRenderer.create(this.models.device, this.models.format)
    } catch (error) {
      console.warn('The Apollo 11 tour could not load pad 39A.', error)
    }
  }

  // The launcher's frame in camera-relative metres: its underside over the pad, x west, z north.
  private world(scene: Apollo11Scene, cameraKm: Vec3): mat4 {
    const frame = padFrame(scene.get)
    const earth = scene.earthKm()
    const at = [0, 1, 2].map((k) => (earth[k] + frame.place[k] - cameraKm[k]) * 1000 + frame.up[k] * LAUNCHER_BOTTOM_M)
    const west = frame.east.map((v) => -v)
    return mat4.fromValues(west[0], west[1], west[2], 0, frame.up[0], frame.up[1], frame.up[2], 0, frame.north[0], frame.north[1], frame.north[2], 0, at[0], at[1], at[2], 1)
  }

  // How far past the camera the pad and its exhaust's clouds reach (m; 0 when not drawn): the metre
  // pass's far plane must take them in, or a cloud drifting past it is cut off from one frame to
  // the next.
  reachM(scene: Apollo11Scene, cameraKm: Vec3): number {
    if (!this.renderer || scene.get >= ORBIT_INSERTION) return 0
    const world = this.world(scene, cameraKm)
    const distance = Math.hypot(world[12], world[13], world[14])
    return distance < NEAR_KM * 1000 ? distance + CLOUDS_REACH_M : 0
  }

  prepare(viewpoint: Viewpoint, scene: Apollo11Scene, cameraKm: Vec3, light: SceneLight): void {
    const world = this.renderer && this.description && scene.get < ORBIT_INSERTION ? this.world(scene, cameraKm) : null
    this.shown = world !== null && Math.hypot(world[12], world[13], world[14]) < NEAR_KM * 1000
    if (!this.shown) return
    this.update(viewpoint, scene, world!, light)
    this.exhaust?.update(viewpoint, world!, exhaustAt(scene.get), { toSun: light.toSun, light: EXHAUST_LIGHT + light.daylight })
  }

  private update(viewpoint: Viewpoint, scene: Apollo11Scene, world: mat4, light: SceneLight): void {
    const description = this.description!
    const rise = scene.ascent()?.rise[0] ?? 0
    const ids = description.assemblies.map((assembly) => assembly.id)
    const materials = LAUNCHER.models[0].materials
    this.renderer!.update(
      viewpoint,
      {
        world,
        toSun: light.toSun,
        explode: 1,
        highlight: NO_HIGHLIGHT,
        cut: 0,
        visibility: ids.map((id) => (id === 'rocket' || id === 'person' ? 0 : 1)),
        // Weathered: the salt air and years of launches - streaked, the paint uneven.
        light: { ...withDaylight(filmLight(1), light.daylight), wear: PAD_WEAR },
        materials: ids.map((id) => materialFor(materials, id)),
        hinges: description.assemblies.map((assembly) => hingeMatrix(assembly.hinge, fold(assembly.id, scene.get))),
        lamps: light.lamps,
        // The Sun's shadows on the pad, and the deck's soft one round them.
        sunShadows: true,
        deck: DECK,
        shadowFocus: { centre: [world[12] + world[4] * 40, world[13] + world[5] * 40, world[14] + world[6] * 40], radius: SHADOW_RADIUS_M },
      },
      // Nothing moved out (the crawler's lift) but the hidden rocket, risen with the real one.
      ids.map((id): [number, number, number] => (id === 'rocket' ? [0, rise, 0] : [0, 0, 0])),
    )
  }

  encodeShadows(encoder: GPUCommandEncoder): void {
    if (this.shown) this.renderer?.encodeShadow(encoder)
  }

  draw(pass: GPURenderPassEncoder): void {
    if (this.shown) this.renderer?.draw(pass)
  }

  // After everything solid in the metre pass: the clouds are laid over it.
  drawsExhaust(): boolean {
    return this.shown && (this.exhaust?.drawing ?? false)
  }

  drawExhaust(pass: GPURenderPassEncoder, depth: GPUTextureView): void {
    if (this.shown) this.exhaust?.draw(pass, depth)
  }
}
