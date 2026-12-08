import { MipmapGenerator } from './mipmaps'

const COLOR_TEXTURE_FORMAT: GPUTextureFormat = 'rgba8unorm-srgb'
const HEIGHT_TEXTURE_FORMAT: GPUTextureFormat = 'rgba8unorm'

// Loads textures from URLs. Any failure (network error, non-OK response, decode failure) degrades
// to a neutral 1x1 fallback instead of blocking rendering (see the MVP design spec's §6): white for
// color maps (the body's flat `color` tint then shows unchanged), mid-gray for height maps (no bump).
export class TextureLoader {
  // Once copying an image on the GPU has failed, every later one is written from its pixels.
  private copyFails = false

  private constructor(
    private readonly device: GPUDevice,
    private readonly mipmaps: MipmapGenerator,
    private readonly dataMipmaps: MipmapGenerator,
  ) {}

  static async create(device: GPUDevice): Promise<TextureLoader> {
    return new TextureLoader(device, await MipmapGenerator.create(device, COLOR_TEXTURE_FORMAT), await MipmapGenerator.create(device, HEIGHT_TEXTURE_FORMAT))
  }

  // sRGB color map with a full mip chain, so small or distant spheres don't shimmer when minified.
  loadColor(url: string): Promise<GPUTexture> {
    return this.loadMipmapped(url, () => this.white())
  }

  // Light a surface gives off by itself (Earth's city lights): sRGB like a color map, but a failed
  // load falls back to black - no light - instead of white.
  loadEmission(url: string): Promise<GPUTexture> {
    return this.loadMipmapped(url, () => this.black())
  }

  // Height maps are numeric data, not light, so they are read back without an sRGB decode - and
  // without mips, since the bump shader always samples level 0.
  async loadHeight(url: string): Promise<GPUTexture> {
    try {
      return this.upload(await fetchBitmap(url), url, HEIGHT_TEXTURE_FORMAT, 1)
    } catch (error) {
      console.warn(`Texture load failed for ${url}, falling back to flat shading.`, error)
      return this.flatHeight()
    }
  }

  // Numbers in an image's channels (the Moon region's slopes and heights): read as they are, no
  // sRGB decode or colour conversion, with mips averaged in the numbers themselves. A failed load
  // falls back to a flat, level texel (slopes 0).
  async loadData(url: string): Promise<GPUTexture> {
    try {
      const bitmap = await fetchBitmap(url, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })
      const mipLevelCount = 1 + Math.floor(Math.log2(Math.max(bitmap.width, bitmap.height)))
      const texture = this.upload(bitmap, url, HEIGHT_TEXTURE_FORMAT, mipLevelCount)
      this.dataMipmaps.generate(texture)
      return texture
    } catch (error) {
      console.warn(`Texture load failed for ${url}, falling back to flat shading.`, error)
      return this.flatHeight()
    }
  }

  white(): GPUTexture {
    return this.solidPixel('fallback white texture', COLOR_TEXTURE_FORMAT, [255, 255, 255, 255])
  }

  black(): GPUTexture {
    return this.solidPixel('fallback black texture', COLOR_TEXTURE_FORMAT, [0, 0, 0, 255])
  }

  flatHeight(): GPUTexture {
    return this.solidPixel('fallback flat bump texture', HEIGHT_TEXTURE_FORMAT, [128, 128, 128, 255])
  }

  private async loadMipmapped(url: string, fallback: () => GPUTexture): Promise<GPUTexture> {
    try {
      const bitmap = await fetchBitmap(url)
      const mipLevelCount = 1 + Math.floor(Math.log2(Math.max(bitmap.width, bitmap.height)))
      const texture = this.upload(bitmap, url, COLOR_TEXTURE_FORMAT, mipLevelCount)
      this.mipmaps.generate(texture)
      return texture
    } catch (error) {
      console.warn(`Texture load failed for ${url}, falling back to flat shading.`, error)
      return fallback()
    }
  }

  // RENDER_ATTACHMENT is required next to COPY_DST even without mip generation: Dawn implements
  // copyExternalImageToTexture's format conversion with a render pass and validates the usage.
  //
  // Where the GPU process cannot copy the image itself (software WebGPU, as in headless test
  // browsers: "Failed to copy content from external image", and soon after the device is lost),
  // the image is decoded to pixels here instead and written to the texture from the CPU.
  private upload(bitmap: ImageBitmap, url: string, format: GPUTextureFormat, mipLevelCount: number): GPUTexture {
    const size = [bitmap.width, bitmap.height]
    const usage = GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT
    const create = () => this.device.createTexture({ label: `texture ${url}`, size, format, mipLevelCount, usage })
    if (!this.copyFails) {
      const texture = create()
      try {
        this.device.queue.copyExternalImageToTexture({ source: bitmap }, { texture }, size)
        return texture
      } catch {
        // The failed copy leaves the texture unusable: a fresh one takes the pixels.
        texture.destroy()
        this.copyFails = true
      }
    }
    const texture = create()
    this.device.queue.writeTexture({ texture }, pixelsOf(bitmap), { bytesPerRow: bitmap.width * 4 }, size)
    return texture
  }

  private solidPixel(label: string, format: GPUTextureFormat, rgba: number[]): GPUTexture {
    const usage = GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST
    const texture = this.device.createTexture({ label, size: [1, 1], format, usage })
    this.device.queue.writeTexture({ texture }, new Uint8Array(rgba), { bytesPerRow: 4 }, [1, 1])
    return texture
  }
}

async function fetchBitmap(url: string, options?: ImageBitmapOptions): Promise<ImageBitmap> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`HTTP ${response.status} loading ${url}`)
  return createImageBitmap(await response.blob(), options)
}

// An image's pixels, RGBA (decoded on the CPU, for writeTexture).
function pixelsOf(bitmap: ImageBitmap): Uint8Array<ArrayBuffer> {
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height)
  const context = canvas.getContext('2d')!
  context.drawImage(bitmap, 0, 0)
  const { data } = context.getImageData(0, 0, bitmap.width, bitmap.height)
  return new Uint8Array(data.buffer, data.byteOffset, data.byteLength)
}
