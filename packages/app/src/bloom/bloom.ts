import { SAMPLE_COUNT } from '../gpu/renderTargets'
import { ADDITIVE_BLEND } from '../gpu/scenePipeline'
import { createFullscreenPipeline, runFullscreenPass } from '../gpu/fullscreenPass'
import { downsampleShaderCode } from '../gpu/downsampleShader'
import { bloomCompositeShaderCode, bloomUpsampleShaderCode, brightPassShaderCode, exposeShaderCode } from './bloomShaders'
import { filmLookValues, type FilmCamera, type FilmLook } from './filmLook'

export const HDR_FORMAT: GPUTextureFormat = 'rgba16float'
const MAX_BLOOM_MIP_LEVELS = 5

interface BloomPipelines {
  sampler: GPUSampler
  brightPass: GPURenderPipeline
  downsample: GPURenderPipeline
  upsample: GPURenderPipeline
  composite: GPURenderPipeline
  expose: GPURenderPipeline
  // The film look's strengths and the grain's seed (see filmLook.ts).
  look: GPUBuffer
}

interface BloomTargets {
  hdrMultisampleTexture: GPUTexture
  hdrResolveTexture: GPUTexture
  bloomTexture: GPUTexture
  mipCount: number
  brightPassBindGroup: GPUBindGroup
  // downsample[i] reads mip i and is drawn into mip i+1; upsample[i] reads mip i+1 and is added onto mip i.
  downsampleBindGroups: GPUBindGroup[]
  upsampleBindGroups: GPUBindGroup[]
  compositeBindGroup: GPUBindGroup
  // A film frame's exposure (the scene's pictures while the shutter is open, their mean), what
  // adds to it, and the bright pass and composite reading it instead of the scene's last picture.
  exposure: GPUTexture
  exposeBindGroup: GPUBindGroup
  exposedBrightPassBindGroup: GPUBindGroup
  exposedCompositeBindGroup: GPUBindGroup
}

// A constant blend: what is added weighs the blend constant, what was there the rest.
const EXPOSE_BLEND: GPUBlendState = {
  color: { srcFactor: 'constant', dstFactor: 'one-minus-constant', operation: 'add' },
  alpha: { srcFactor: 'one', dstFactor: 'zero', operation: 'add' },
}

// HDR glow around the Sun: the scene renders into an HDR target, whose over-bright parts are blurred
// down and up a half-resolution mip chain, added back and tonemapped onto the swapchain.
export class Bloom {
  private constructor(
    private readonly device: GPUDevice,
    private readonly pipelines: BloomPipelines,
    private targets: BloomTargets,
  ) {}

  // Bloom is a nicety: if its setup fails, the app falls back to rendering straight to the swapchain.
  // `depth`: the scene's depth buffer, which the film look's occlusion reads.
  static async tryCreate(device: GPUDevice, swapchainFormat: GPUTextureFormat, size: { width: number; height: number }, depth: GPUTextureView): Promise<Bloom | null> {
    try {
      const pipelines = await createBloomPipelines(device, swapchainFormat)
      return new Bloom(device, pipelines, createBloomTargets(device, pipelines, { size, depth }))
    } catch (error) {
      console.warn('Bloom post-processing unavailable, falling back to direct rendering.', error)
      return null
    }
  }

  resize(size: { width: number; height: number }, depth: GPUTextureView): void {
    destroyBloomTargets(this.targets)
    this.targets = createBloomTargets(this.device, this.pipelines, { size, depth })
  }

  // The scene pass draws into the multisampled HDR texture and resolves into a sampleable one.
  sceneAttachment(): { view: GPUTextureView; resolveTarget: GPUTextureView } {
    return { view: this.targets.hdrMultisampleTexture.createView(), resolveTarget: this.targets.hdrResolveTexture.createView() }
  }

  // The resolved scene, where camera effects draw before bloom picks it up.
  sceneImageView(): GPUTextureView {
    return this.targets.hdrResolveTexture.createView()
  }

  // Bright pass -> downsample chain -> upsample chain -> composite + tonemap onto the swapchain, with
  // the scene's film look (`seed` moves the grain from frame to frame).
  // `exposed`: from the film frame's exposure, not the scene's last picture.
  composite(encoder: GPUCommandEncoder, swapchainView: GPUTextureView, { look, seed, camera, exposed }: { look: FilmLook; seed: number; camera: FilmCamera; exposed?: boolean }): void {
    const { pipelines, targets } = this
    const [bright, composite] = exposed ? [targets.exposedBrightPassBindGroup, targets.exposedCompositeBindGroup] : [targets.brightPassBindGroup, targets.compositeBindGroup]
    this.device.queue.writeBuffer(pipelines.look, 0, filmLookValues(look, seed, camera))
    const mipView = (level: number) => targets.bloomTexture.createView({ baseMipLevel: level, mipLevelCount: 1 })
    const pass = (pipeline: GPURenderPipeline, bindGroup: GPUBindGroup, target: GPUTextureView, loadOp: GPULoadOp = 'clear') =>
      runFullscreenPass(encoder, { pipeline, bindGroup, target, loadOp })
    pass(pipelines.brightPass, bright, mipView(0))
    for (let i = 0; i < targets.mipCount - 1; i++) pass(pipelines.downsample, targets.downsampleBindGroups[i], mipView(i + 1))
    for (let i = targets.mipCount - 2; i >= 0; i--) pass(pipelines.upsample, targets.upsampleBindGroups[i], mipView(i), 'load')
    pass(pipelines.composite, composite, swapchainView)
  }

  // The scene's picture added into the film frame's exposure, weighing `weight` (1: it alone).
  expose(encoder: GPUCommandEncoder, weight: number): void {
    const pass = encoder.beginRenderPass({ label: 'expose', colorAttachments: [{ view: this.targets.exposure.createView(), loadOp: 'load', storeOp: 'store' }] })
    pass.setPipeline(this.pipelines.expose)
    pass.setBindGroup(0, this.targets.exposeBindGroup)
    pass.setBlendConstant([weight, weight, weight, 1])
    pass.draw(3)
    pass.end()
  }
}

async function createBloomPipelines(device: GPUDevice, swapchainFormat: GPUTextureFormat): Promise<BloomPipelines> {
  return {
    sampler: device.createSampler({ magFilter: 'linear', minFilter: 'linear', addressModeU: 'clamp-to-edge', addressModeV: 'clamp-to-edge' }),
    brightPass: await createFullscreenPipeline(device, { label: 'bright-pass pipeline', code: brightPassShaderCode, format: HDR_FORMAT }),
    downsample: await createFullscreenPipeline(device, { label: 'bloom downsample pipeline', code: downsampleShaderCode, format: HDR_FORMAT }),
    upsample: await createFullscreenPipeline(device, { label: 'bloom upsample pipeline', code: bloomUpsampleShaderCode, format: HDR_FORMAT, blend: ADDITIVE_BLEND }),
    composite: await createFullscreenPipeline(device, { label: 'bloom composite pipeline', code: bloomCompositeShaderCode, format: swapchainFormat }),
    expose: await createFullscreenPipeline(device, { label: 'expose pipeline', code: exposeShaderCode, format: HDR_FORMAT, blend: EXPOSE_BLEND }),
    look: device.createBuffer({ label: 'film look', size: 64, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST }),
  }
}

function computeMipCount(width: number, height: number): number {
  const smallestDimension = Math.max(1, Math.min(width, height))
  const maxPossibleLevels = Math.floor(Math.log2(smallestDimension)) + 1
  return Math.max(1, Math.min(MAX_BLOOM_MIP_LEVELS, maxPossibleLevels))
}

function createBloomTargets(device: GPUDevice, pipelines: BloomPipelines, { size, depth }: { size: { width: number; height: number }; depth: GPUTextureView }): BloomTargets {
  const hdrMultisampleTexture = device.createTexture({
    label: 'hdr msaa color',
    size: [size.width, size.height],
    format: HDR_FORMAT,
    sampleCount: SAMPLE_COUNT,
    usage: GPUTextureUsage.RENDER_ATTACHMENT,
  })
  const hdrResolveTexture = createSampleableTexture(device, 'hdr resolve', [size.width, size.height], 1)
  const bloomSize = [Math.max(1, Math.floor(size.width / 2)), Math.max(1, Math.floor(size.height / 2))]
  const mipCount = computeMipCount(bloomSize[0], bloomSize[1])
  const bloomTexture = createSampleableTexture(device, 'bloom mip chain', bloomSize, mipCount)
  const mipView = (level: number) => bloomTexture.createView({ baseMipLevel: level, mipLevelCount: 1 })
  const bindGroup = (pipeline: GPURenderPipeline, resources: GPUBindingResource[]) =>
    device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: [pipelines.sampler, ...resources].map((resource, binding) => ({ binding, resource })),
    })
  const levels = Array.from({ length: mipCount - 1 }, (_, i) => i)
  const exposure = createSampleableTexture(device, 'film exposure', [size.width, size.height], 1)
  return {
    exposure,
    exposeBindGroup: bindGroup(pipelines.expose, [hdrResolveTexture.createView()]),
    exposedBrightPassBindGroup: bindGroup(pipelines.brightPass, [exposure.createView()]),
    exposedCompositeBindGroup: bindGroup(pipelines.composite, [exposure.createView(), mipView(0), { buffer: pipelines.look }, depth]),
    hdrMultisampleTexture,
    hdrResolveTexture,
    bloomTexture,
    mipCount,
    brightPassBindGroup: bindGroup(pipelines.brightPass, [hdrResolveTexture.createView()]),
    downsampleBindGroups: levels.map((i) => bindGroup(pipelines.downsample, [mipView(i)])),
    upsampleBindGroups: levels.map((i) => bindGroup(pipelines.upsample, [mipView(i + 1)])),
    compositeBindGroup: bindGroup(pipelines.composite, [hdrResolveTexture.createView(), mipView(0), { buffer: pipelines.look }, depth]),
  }
}

function createSampleableTexture(device: GPUDevice, label: string, size: number[], mipLevelCount: number): GPUTexture {
  return device.createTexture({
    label,
    size,
    format: HDR_FORMAT,
    mipLevelCount,
    usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
  })
}

function destroyBloomTargets(targets: BloomTargets): void {
  targets.hdrMultisampleTexture.destroy()
  targets.hdrResolveTexture.destroy()
  targets.bloomTexture.destroy()
  targets.exposure.destroy()
}
