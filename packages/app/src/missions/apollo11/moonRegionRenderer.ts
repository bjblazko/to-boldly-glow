import { mat4 } from 'gl-matrix'
import type { Viewpoint } from '../../camera/viewpoint'
import type { Vec3 } from '../../math/tuples'
import { ModelRenderer, type ModelContext, type Relief } from '../../spacecraft/modelRenderer'
import { KM_PER_UNIT, type Apollo11Scene } from './apollo11Scene'
import { coarseHeights, moonRegion, regionMiddle, type RegionDescription } from './moonRegion'
import { fromMoonFrame, moonAxes64 } from './moonOrientation'

// The region of the Moon the tour flies over low, drawn with the Moon in the world's pass (scene
// units, its near plane kept by the ground): mountains and craters on the horizon from lunar orbit.

const URL = 'data/apollo11'
// Drawn while the camera is within this of the Moon's centre (km).
const NEAR_MOON_KM = 6000
const NO_HIGHLIGHT = { assembly: -1, strength: 0 }

// The region's maps on the GPU, for the ground cap round the site to be laid with them too.
export interface RegionMaps {
  colour: GPUTexture
  detail: GPUTexture
  heights: GPUTexture
  relief: Relief
}

export class MoonRegionRenderer {
  private renderer: ModelRenderer | null = null
  private middle: Vec3 = [0, 0, 0]
  private shown = false
  // Its maps, once loaded (null: it did not load, or has no relief map).
  maps: RegionMaps | null = null

  constructor(private readonly models: ModelContext) {}

  async load(hole: { latitude: number; longitude: number; radius: number }): Promise<void> {
    if (this.renderer) return
    try {
      const [region, heights] = await Promise.all([fetch(`${URL}/moon-region.json`).then((r) => r.json() as Promise<RegionDescription>), fetch(`${URL}/moon-region-heights.bin`).then((r) => r.arrayBuffer())])
      const raw = new Uint16Array(heights)
      const data = moonRegion(region, raw, hole)
      this.middle = regionMiddle(region)
      // Its relief map: the ground shaded finer than the mesh, and shadowed (reliefShader.ts).
      const colour = await this.models.textures.loadColor(`${URL}/${region.colour.file}`)
      this.maps = region.relief ? { colour, ...(await this.reliefTextures(region, raw)) } : null
      this.renderer = await ModelRenderer.create(this.models, data, URL, { colour, region: this.maps ? { relief: this.maps.detail, heights: this.maps.heights, colour } : undefined })
    } catch (error) {
      console.warn('The Apollo 11 tour could not load the region of the Moon round Tranquility Base.', error)
    }
  }

  private async reliefTextures(region: RegionDescription, raw: Uint16Array): Promise<Omit<RegionMaps, 'colour'>> {
    const { halves, lowestM } = coarseHeights(raw)
    const { width, height } = region.heights
    const heights = this.models.device.createTexture({ label: 'moon region heights', size: [width, height], format: 'r16float', usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST })
    this.models.device.queue.writeTexture({ texture: heights }, halves, { bytesPerRow: width * 2 }, [width, height])
    return { detail: await this.models.textures.loadData(`${URL}/${region.relief!.file}`), heights, relief: { bounds: region.bounds, lowestM } }
  }

  // `cameraKm`: the eye from the scene's origin.
  prepare(viewpoint: Viewpoint, scene: Apollo11Scene, cameraKm: Vec3): void {
    const moon = scene.moonKm()
    const fromCentre = Math.hypot(moon[0] - cameraKm[0], moon[1] - cameraKm[1], moon[2] - cameraKm[2])
    this.shown = this.renderer !== null && fromCentre < NEAR_MOON_KM
    if (!this.shown) return
    const axes = scene.moonAxesNow()
    // The region's middle in double precision, the rest a small turn and the metres to units.
    const middle = fromMoonFrame(moonAxes64(scene.julianDay()), this.middle.map((m) => m / 1000))
    const world = mat4.fromTranslation(mat4.create(), [(moon[0] + middle[0]) / KM_PER_UNIT, (moon[1] + middle[1]) / KM_PER_UNIT, (moon[2] + middle[2]) / KM_PER_UNIT])
    mat4.multiply(world, world, axes)
    mat4.scale(world, world, [1 / (KM_PER_UNIT * 1000), 1 / (KM_PER_UNIT * 1000), 1 / (KM_PER_UNIT * 1000)])
    this.renderer!.update(viewpoint, { world, toSun: scene.toSun, explode: 0, highlight: NO_HIGHLIGHT, cut: 0, light: { sun: 1.15, fill: 0.012 }, materials: [{ shininess: 2, shine: 0 }], space: { bounce: null, relief: this.maps?.relief } }, [[0, 0, 0]])
  }

  draw(pass: GPURenderPassEncoder): void {
    if (this.shown) this.renderer?.draw(pass)
  }
}
