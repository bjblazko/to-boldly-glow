import { mat4 } from 'gl-matrix'
import type { Viewpoint } from '../../camera/viewpoint'
import { createScenePipeline } from '../../gpu/scenePipeline'
import type { Vec3 } from '../../math/tuples'
import type { ModelContext } from '../../spacecraft/modelRenderer'
import { inPadFrame, PAD_AXES, PAD_GROUND_RADIUS_KM, padFrame } from './launchSite'
import { LAUNCH_WORLD_FLOATS, launchWorldShaderCode } from './launchWorldShader'

// The world round pad 39A (launchWorldShader.ts): the ground in five nested pictures under the
// day's air and clouds, drawn as the first thing in front of the bodies while the Saturn V is on
// the pad and climbing; its sky fades out with height, so space shows through it on the way up. The
// heaped clouds, marched through as volumes, cost the most: drawn first into a picture of half the
// size each way, laid over the ground and under the cirrus by the world's own pass.

const URL = 'data/apollo11'
const HEAPS_FORMAT: GPUTextureFormat = 'rgba16float'
// The sunlight's strength, as the craft are lit (a white card square to it shows this).
export const DAYLIGHT = 1.2
// Premultiplied: the sky's light added, what is behind it dimmed by its opacity.
const OVER: GPUBlendState = {
  color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' },
  alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' },
}

interface Imagery {
  mount: [number, number]
  pictures: { name: string; file: string; side?: number; west?: number; south?: number; east?: number; north?: number }[]
}

export interface LaunchView {
  get: number
  // The eye and Earth's centre, km from the floating origin.
  eyeKm: Vec3
  earthKm: Vec3
  toSun: Vec3
  // How much of the world is drawn (0: none - it fades in and out with the launch's stations).
  shown: number
}

interface Gpu {
  pipeline: GPURenderPipeline
  heapsPipeline: GPURenderPipeline
  uniforms: GPUBuffer
  maps: GPUTextureView[]
  sampler: GPUSampler
}

// The half-size picture of the heaped clouds, and the bind groups reading it and drawing it.
interface Heaps {
  texture: GPUTexture
  world: GPUBindGroup
  heaps: GPUBindGroup
}

export class LaunchWorld {
  private gpu: Gpu | null = null
  private heaps: Heaps | null = null
  private imagery: Imagery | null = null
  private shown = 0

  constructor(private readonly models: ModelContext) {}

  async load(): Promise<void> {
    if (this.gpu) return
    try {
      const { device } = this.models
      const imagery = (await fetch(`${URL}/launch-imagery.json`).then((r) => r.json())) as Imagery
      const pipeline = await createScenePipeline(device, { label: 'launch world', code: launchWorldShaderCode, format: this.models.format, blend: OVER, primitive: { topology: 'triangle-list' }, depth: { write: false, compare: 'always' } })
      const module = device.createShaderModule({ label: 'launch heaps shader', code: launchWorldShaderCode })
      const heapsPipeline = await device.createRenderPipelineAsync({ label: 'launch heaps pipeline', layout: 'auto', vertex: { module, entryPoint: 'vs' }, fragment: { module, entryPoint: 'fsHeaps', targets: [{ format: HEAPS_FORMAT }] }, primitive: { topology: 'triangle-list' } })
      const maps = await Promise.all(['pad', 'cape', 'coast', 'ocean', 'region'].map((name) => this.models.textures.loadColor(`${URL}/${imagery.pictures.find((p) => p.name === name)!.file}`)))
      const sampler = device.createSampler({ label: 'launch world', addressModeU: 'clamp-to-edge', addressModeV: 'clamp-to-edge', magFilter: 'linear', minFilter: 'linear', mipmapFilter: 'linear', maxAnisotropy: 16 })
      const uniforms = device.createBuffer({ label: 'launch world uniforms', size: LAUNCH_WORLD_FLOATS * 4, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
      this.imagery = imagery
      this.gpu = { pipeline, heapsPipeline, uniforms, maps: maps.map((map) => map.createView()), sampler }
    } catch (error) {
      console.warn('The Apollo 11 tour could not load the ground round pad 39A.', error)
    }
  }

  prepare(viewpoint: Viewpoint, view: LaunchView): void {
    this.shown = this.gpu ? view.shown : 0
    if (this.shown <= 0) return
    this.fitHeaps(viewpoint.pixels)
    this.models.device.queue.writeBuffer(this.gpu!.uniforms, 0, this.values(viewpoint, view))
  }

  // The heaped clouds' picture at half the size of the frame's, made anew when that changes.
  private fitHeaps(pixels: { width: number; height: number }): void {
    const [width, height] = [Math.max(1, Math.ceil(pixels.width / 2)), Math.max(1, Math.ceil(pixels.height / 2))]
    if (this.heaps && this.heaps.texture.width === width && this.heaps.texture.height === height) return
    this.heaps?.texture.destroy()
    const { device } = this.models
    const gpu = this.gpu!
    const texture = device.createTexture({ label: 'launch heaps', size: [width, height], format: HEAPS_FORMAT, usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING })
    const uniforms = { binding: 0, resource: { buffer: gpu.uniforms } }
    const world = device.createBindGroup({ label: 'launch world', layout: gpu.pipeline.getBindGroupLayout(0), entries: [uniforms, ...gpu.maps.slice(0, 4).map((resource, i) => ({ binding: i + 1, resource })), { binding: 5, resource: gpu.sampler }, { binding: 6, resource: texture.createView() }, { binding: 7, resource: gpu.maps[4] }] })
    const heaps = device.createBindGroup({ label: 'launch heaps', layout: gpu.heapsPipeline.getBindGroupLayout(0), entries: [uniforms] })
    this.heaps = { texture, world, heaps }
  }

  // Before the scene's pass: the heaped clouds into their own picture.
  encodeHeaps(encoder: GPUCommandEncoder): void {
    if (this.shown <= 0 || !this.heaps) return
    const pass = encoder.beginRenderPass({ label: 'launch heaps', colorAttachments: [{ view: this.heaps.texture.createView(), loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 0] }] })
    pass.setPipeline(this.gpu!.heapsPipeline)
    pass.setBindGroup(0, this.heaps.heaps)
    pass.draw(3)
    pass.end()
  }

  private values(viewpoint: Viewpoint, view: LaunchView): Float32Array<ArrayBuffer> {
    const frame = padFrame(view.get)
    const values = new Float32Array(LAUNCH_WORLD_FLOATS)
    values.set(rayMatrix(viewpoint), 0)
    values.set([...frame.east, 0, ...frame.north, 0, ...frame.up, 0], 16)
    values.set([...inPadFrame(frame, view.earthKm, view.eyeKm), PAD_GROUND_RADIUS_KM * 1000], 28)
    const local = (v: Vec3) => [frame.east, frame.north, frame.up].map((axis) => axis[0] * v[0] + axis[1] * v[1] + axis[2] * v[2])
    values.set([...local(view.toSun), DAYLIGHT], 32)
    this.placePictures(values)
    values.set([...PAD_AXES.east, 0, ...PAD_AXES.north, 0, ...PAD_AXES.up, 0], 48)
    values.set([view.get, this.shown, viewpoint.pixels.width, viewpoint.pixels.height], 60)
    return values
  }

  // Where each of the ground's pictures lies.
  private placePictures(values: Float32Array): void {
    const imagery = this.imagery!
    const side = (name: string) => imagery.pictures.find((p) => p.name === name)!.side!
    values.set([imagery.mount[0], imagery.mount[1], side('pad'), side('cape')], 36)
    const box = (name: string) => {
      const p = imagery.pictures.find((each) => each.name === name)!
      return [p.west!, p.south!, p.east!, p.north!]
    }
    values.set([...box('coast'), ...box('ocean')], 40)
    values.set([side('region'), 0, 0, 0], 64)
  }

  draw(pass: GPURenderPassEncoder): void {
    if (this.shown <= 0 || !this.gpu || !this.heaps) return
    pass.setPipeline(this.gpu.pipeline)
    pass.setBindGroup(0, this.heaps.world)
    pass.draw(3)
  }
}

// Clip space back to a view ray: the camera's turn and projection, without its place.
function rayMatrix(viewpoint: Viewpoint): mat4 {
  const view = mat4.clone(viewpoint.view)
  view[12] = view[13] = view[14] = 0
  return mat4.invert(mat4.create(), mat4.multiply(mat4.create(), viewpoint.projection, view)) ?? mat4.create()
}
