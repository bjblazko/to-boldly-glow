import { mat4 } from 'gl-matrix'
import type { Viewpoint } from '../../camera/viewpoint'
import { createUniformBinding, writeUniforms, type UniformBinding } from '../../gpu/buffers'
import { createScenePipeline } from '../../gpu/scenePipeline'
import type { Vec3 } from '../../math/tuples'
import type { ModelContext } from '../../spacecraft/modelRenderer'
import { inPadFrame, PAD_AXES, PAD_GROUND_RADIUS_KM, padFrame } from './launchSite'
import { LAUNCH_WORLD_FLOATS, launchWorldShaderCode } from './launchWorldShader'

// The world round pad 39A (launchWorldShader.ts): the ground in four nested pictures under the
// day's air and clouds, drawn as the first thing in front of the bodies while the Saturn V is on
// the pad and climbing; its sky fades out with height, so space shows through it on the way up.

const URL = 'data/apollo11'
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

export class LaunchWorld {
  private pipeline: GPURenderPipeline | null = null
  private uniforms: UniformBinding | null = null
  private imagery: Imagery | null = null
  private shown = 0

  constructor(private readonly models: ModelContext) {}

  async load(): Promise<void> {
    if (this.pipeline) return
    try {
      const imagery = (await fetch(`${URL}/launch-imagery.json`).then((r) => r.json())) as Imagery
      const pipeline = await createScenePipeline(this.models.device, { label: 'launch world', code: launchWorldShaderCode, format: this.models.format, blend: OVER, primitive: { topology: 'triangle-list' }, depth: { write: false, compare: 'always' } })
      const maps = await Promise.all(['pad', 'cape', 'coast', 'ocean'].map((name) => this.models.textures.loadColor(`${URL}/${imagery.pictures.find((p) => p.name === name)!.file}`)))
      const sampler = this.models.device.createSampler({ label: 'launch world', addressModeU: 'clamp-to-edge', addressModeV: 'clamp-to-edge', magFilter: 'linear', minFilter: 'linear', mipmapFilter: 'linear', maxAnisotropy: 16 })
      this.uniforms = createUniformBinding(this.models.device, pipeline, { label: 'launch world', floatCount: LAUNCH_WORLD_FLOATS, resources: [...maps.map((map) => map.createView()), sampler] })
      this.imagery = imagery
      this.pipeline = pipeline
    } catch (error) {
      console.warn('The Apollo 11 tour could not load the ground round pad 39A.', error)
    }
  }

  prepare(viewpoint: Viewpoint, view: LaunchView): void {
    this.shown = this.pipeline ? view.shown : 0
    if (this.shown <= 0) return
    writeUniforms(this.models.device, this.uniforms!, this.values(viewpoint, view))
  }

  private values(viewpoint: Viewpoint, view: LaunchView): Float32Array<ArrayBuffer> {
    const frame = padFrame(view.get)
    const values = new Float32Array(LAUNCH_WORLD_FLOATS)
    values.set(rayMatrix(viewpoint), 0)
    values.set([...frame.east, 0, ...frame.north, 0, ...frame.up, 0], 16)
    values.set([...inPadFrame(frame, view.earthKm, view.eyeKm), PAD_GROUND_RADIUS_KM * 1000], 28)
    const local = (v: Vec3) => [frame.east, frame.north, frame.up].map((axis) => axis[0] * v[0] + axis[1] * v[1] + axis[2] * v[2])
    values.set([...local(view.toSun), DAYLIGHT], 32)
    const imagery = this.imagery!
    const side = (name: string) => imagery.pictures.find((p) => p.name === name)!.side!
    values.set([imagery.mount[0], imagery.mount[1], side('pad'), side('cape')], 36)
    const box = (name: string) => {
      const p = imagery.pictures.find((each) => each.name === name)!
      return [p.west!, p.south!, p.east!, p.north!]
    }
    values.set([...box('coast'), ...box('ocean')], 40)
    values.set([...PAD_AXES.east, 0, ...PAD_AXES.north, 0, ...PAD_AXES.up, 0], 48)
    values.set([view.get, this.shown], 60)
    return values
  }

  draw(pass: GPURenderPassEncoder): void {
    if (this.shown <= 0 || !this.pipeline) return
    pass.setPipeline(this.pipeline)
    pass.setBindGroup(0, this.uniforms!.bindGroup)
    pass.draw(3)
  }
}

// Clip space back to a view ray: the camera's turn and projection, without its place.
function rayMatrix(viewpoint: Viewpoint): mat4 {
  const view = mat4.clone(viewpoint.view)
  view[12] = view[13] = view[14] = 0
  return mat4.invert(mat4.create(), mat4.multiply(mat4.create(), viewpoint.projection, view)) ?? mat4.create()
}
