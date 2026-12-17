import sharp from 'sharp'

// Taking out of a picture what was built after 1969: a patch of it copied over from elsewhere in the
// same picture (ground of the same kind, an offset away, or mirrored), its edge feathered, the patch
// given in metres east and north of the picture's middle.

type Point = [number, number]

export interface Patch {
  what: string
  // The outline to cover (m).
  outline: Point[]
  // Where its cover comes from: shifted by an offset (m), or mirrored across a line east = x or north = y.
  from: { shift: Point } | { mirrorEast: number } | { mirrorNorth: number }
  // How soft its edge is (m).
  feather: number
}

interface Frame {
  side: number
  pixels: number
}

const toPixels = ({ side, pixels }: Frame, [east, north]: Point): Point => [pixels / 2 + (east / side) * pixels, pixels / 2 - (north / side) * pixels]

async function mask(frame: Frame, patch: Patch): Promise<Buffer> {
  const points = patch.outline.map((p) => toPixels(frame, p).join(',')).join(' ')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${frame.pixels}" height="${frame.pixels}"><rect width="100%" height="100%" fill="black"/><polygon points="${points}" fill="white"/></svg>`
  const sigma = Math.max(0.3, ((patch.feather / frame.side) * frame.pixels) / 2)
  return sharp(Buffer.from(svg)).blur(sigma).greyscale().extractChannel(0).raw().toBuffer()
}

// The cover: the whole picture moved or mirrored, so a pixel of the patch reads where it comes from.
async function cover(image: Buffer, frame: Frame, patch: Patch): Promise<Buffer> {
  const { from } = patch
  const base = sharp(image, { raw: { width: frame.pixels, height: frame.pixels, channels: 3 } })
  if ('mirrorEast' in from) {
    const flipped = await base.flop().raw().toBuffer()
    const shift = Math.round((2 * from.mirrorEast * frame.pixels) / frame.side)
    return moved(flipped, frame.pixels, shift, 0)
  }
  if ('mirrorNorth' in from) {
    const flipped = await base.flip().raw().toBuffer()
    const shift = Math.round((-2 * from.mirrorNorth * frame.pixels) / frame.side)
    return moved(flipped, frame.pixels, 0, shift)
  }
  const [dx, dy] = [Math.round((-from.shift[0] / frame.side) * frame.pixels), Math.round((from.shift[1] / frame.side) * frame.pixels)]
  return moved(image, frame.pixels, dx, dy)
}

// The picture moved by pixels (its edges repeated).
function moved(image: Buffer, size: number, dx: number, dy: number): Buffer {
  const out = Buffer.alloc(image.length)
  for (let y = 0; y < size; y++) {
    const sy = Math.min(size - 1, Math.max(0, y - dy))
    for (let x = 0; x < size; x++) {
      const sx = Math.min(size - 1, Math.max(0, x - dx))
      image.copy(out, (y * size + x) * 3, (sy * size + sx) * 3, (sy * size + sx) * 3 + 3)
    }
  }
  return out
}

// Every patch onto the picture (raw RGB), each copied from the picture as it was before any.
export async function retouch(image: Buffer, frame: Frame, patches: Patch[]): Promise<Buffer> {
  const out = Buffer.from(image)
  for (const patch of patches) {
    const [alpha, source] = await Promise.all([mask(frame, patch), cover(image, frame, patch)])
    for (let i = 0; i < alpha.length; i++) {
      const a = alpha[i] / 255
      if (a === 0) continue
      for (let c = 0; c < 3; c++) out[i * 3 + c] = Math.round(out[i * 3 + c] * (1 - a) + source[i * 3 + c] * a)
    }
  }
  return out
}
