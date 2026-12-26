import type { FilmCamera, FilmLook } from '../bloom/filmLook'
import type { GpuContext } from '../gpu/device'
import { createRenderTargets, destroyRenderTargets, type RenderTargets } from '../gpu/renderTargets'
import { Bloom, HDR_FORMAT } from '../bloom/bloom'

// Dark navy space. The direct path writes it to the (non-sRGB) swapchain as is; the bloom path's
// composite tonemaps afterward (AgX, which display-encodes), so its HDR clear value is linear light
// (^2.2) rather than the display value, which would come out as a washed-out gray.
const DIRECT_BACKGROUND: GPUColorDict = { r: 0.02, g: 0.02, b: 0.05, a: 1 }
const HDR_BACKGROUND: GPUColorDict = { r: 0.02 ** 2.2, g: 0.02 ** 2.2, b: 0.05 ** 2.2, a: 1 }

// Where the scene pass draws: into bloom's HDR targets when bloom is available (it then composites
// onto the swapchain), otherwise into a multisampled target resolved straight to the swapchain.
export class SceneTargets {
  private depth: { texture: GPUTexture; view: GPUTextureView } | null = null

  private constructor(
    private readonly gpu: GpuContext,
    private readonly canvas: HTMLCanvasElement,
    private readonly bloom: Bloom | null,
    private targets: RenderTargets,
  ) {}

  static async create(gpu: GpuContext, canvas: HTMLCanvasElement): Promise<SceneTargets> {
    const targets = createRenderTargets(gpu.device, gpu.format, canvas.width, canvas.height)
    const bloom = await Bloom.tryCreate(gpu.device, gpu.format, canvas, targets.depthTexture.createView())
    return new SceneTargets(gpu, canvas, bloom, targets)
  }

  get bloomSupported(): boolean {
    return this.bloom !== null
  }

  // The format every scene pipeline renders into.
  get sceneFormat(): GPUTextureFormat {
    return this.bloom ? HDR_FORMAT : this.gpu.format
  }

  // Call after the canvas's backing store changed size.
  resize(): void {
    destroyRenderTargets(this.targets)
    this.targets = createRenderTargets(this.gpu.device, this.gpu.format, this.canvas.width, this.canvas.height)
    this.bloom?.resize(this.canvas, this.targets.depthTexture.createView())
  }

  // `more`: a soft pass follows, drawing on into the same (multisampled) picture.
  beginScenePass(encoder: GPUCommandEncoder, more = false): GPURenderPassEncoder {
    return encoder.beginRenderPass({
      colorAttachments: [{ ...this.sceneColor(), clearValue: this.bloom ? HDR_BACKGROUND : DIRECT_BACKGROUND, loadOp: 'clear', storeOp: more ? 'store' : 'discard' }],
      depthStencilAttachment: {
        view: this.targets.depthTexture.createView(),
        depthClearValue: 1.0,
        depthLoadOp: 'clear',
        depthStoreOp: 'store',
      },
    })
  }

  // The soft things (smoke) after the scene: on into its picture, its depth read only - and bound
  // as a texture (depthView) for them to read.
  beginSoftPass(encoder: GPUCommandEncoder): GPURenderPassEncoder {
    return encoder.beginRenderPass({
      label: 'soft pass',
      colorAttachments: [{ ...this.sceneColor(), loadOp: 'load', storeOp: 'discard' }],
      depthStencilAttachment: { view: this.depthView(), depthReadOnly: true },
    })
  }

  // The scene's depth (multisampled), one view for as long as the targets last.
  depthView(): GPUTextureView {
    if (this.depth?.texture !== this.targets.depthTexture) this.depth = { texture: this.targets.depthTexture, view: this.targets.depthTexture.createView() }
    return this.depth.view
  }

  private sceneColor(): { view: GPUTextureView; resolveTarget: GPUTextureView } {
    return this.bloom ? this.bloom.sceneAttachment() : { view: this.targets.multisampleColorTexture.createView(), resolveTarget: this.swapchainView() }
  }

  // Camera effects draw onto the resolved scene image (see gpu/cameraEffectPipeline.ts) - before
  // bloom, so their bright cores bloom too.
  beginCameraEffectsPass(encoder: GPUCommandEncoder): GPURenderPassEncoder {
    const view = this.bloom ? this.bloom.sceneImageView() : this.swapchainView()
    return encoder.beginRenderPass({ label: 'camera effects pass', colorAttachments: [{ view, loadOp: 'load', storeOp: 'store' }] })
  }

  // After the scene and camera-effects passes: bloom's composite is then the only write to the
  // swapchain. Without bloom there is no HDR image, so nothing to tonemap either.
  present(encoder: GPUCommandEncoder, finish: { look: FilmLook; seed: number; camera: FilmCamera; exposed?: boolean }): void {
    this.bloom?.composite(encoder, this.swapchainView(), finish)
  }

  // The scene's picture into a film frame's exposure (bloom.ts's expose); false without bloom (no
  // HDR picture: no film frames either).
  expose(encoder: GPUCommandEncoder, weight: number): boolean {
    this.bloom?.expose(encoder, weight)
    return this.bloom !== null
  }

  private swapchainView(): GPUTextureView {
    return this.gpu.context.getCurrentTexture().createView()
  }
}
