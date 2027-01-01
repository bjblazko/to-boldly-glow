import sharp from 'sharp'
import type { Footprint } from '../../app/src/missions/apollo11/evaTimeline'

// The ground's fine relief as slope maps, worked out here so the headset samples each once: red and
// green how steeply the ground rises to the east and north (half is level), blue its lightness.

const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)))
const encode = (slope: number) => clamp(127.5 + 127.5 * Math.max(-1, Math.min(1, slope)))

// The regolith's grain (the data pipeline's tile: height in red, lightness in green). `depth`: a
// texel's height step as a slope (the web app's shader uses the same).
export async function regolithSlopes(source: string, target: string, depth = 17): Promise<void> {
  const { data, info } = await sharp(source).raw().toBuffer({ resolveWithObject: true })
  const { width, height, channels } = info
  const at = (x: number, y: number, c: number) => data[(((y + height) % height) * width + ((x + width) % width)) * channels + c] / 255
  const out = Buffer.alloc(width * height * 3)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      out.set([encode((at(x + 1, y, 0) - at(x, y, 0)) * depth), encode((at(x, y + 1, 0) - at(x, y, 0)) * depth), clamp(at(x, y, 1) * 255)], (y * width + x) * 3)
    }
  }
  await sharp(out, { raw: { width, height, channels: 3 } }).png().toFile(target)
}

export const PRINTS = { east: -17, north: -8.5, size: 24, pixels: 4096 }

// How deep a boot's sole is pressed in at a place of it (m; x across, z toward the toe), and how
// far the dust is pushed up round it.
function printDepth(x: number, z: number): number {
  const half = z > -0.04 ? 0.062 : 0.052
  const along = Math.max(0, Math.abs(z - 0.002) - 0.1)
  // Distance outside a sole rounded at heel and toe.
  const outside = Math.hypot(Math.max(0, Math.abs(x) - half + 0.045), along) - 0.045 - Math.max(0, 0.02 - along)
  if (outside > 0.035) return 0
  if (outside > 0) return 0.006 * Math.sin((outside / 0.035) * Math.PI)
  const wall = Math.min(1, -outside / 0.006)
  // The overshoe's bars, 2.6 cm apart.
  const bars = Math.abs(((z / 0.026) % 1 + 1) % 1 - 0.5) < 0.25 ? 0.006 : 0
  return -wall * (0.022 - bars)
}

// Presses one boot into the heights (`n` a side); the later one wipes out the earlier where it steps.
function press(height: Float32Array, n: number, print: Footprint): void {
  const texel = PRINTS.size / n
  const angle = (print.facing * Math.PI) / 180
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
  const [cx, cy] = [(print.east - PRINTS.east) / texel, (print.north - PRINTS.north) / texel]
  const reach = Math.ceil(0.22 / texel)
  const range = (c: number) => [Math.max(0, Math.floor(c) - reach), Math.min(n, c + reach)]
  const [[left, right], [bottom, top]] = [range(cx), range(cy)]
  for (let y = bottom; y < top; y++) {
    for (let x = left; x < right; x++) {
      const [e, m] = [(x + 0.5 - cx) * texel, (y + 0.5 - cy) * texel]
      const depth = printDepth(e * cos - m * sin, e * sin + m * cos)
      if (depth < 0 || (depth > 0 && height[y * n + x] >= 0)) height[y * n + x] = depth
    }
  }
}

export async function footprintSlopes(prints: readonly Footprint[], target: string): Promise<void> {
  const n = PRINTS.pixels
  const texel = PRINTS.size / n
  const height = new Float32Array(n * n)
  for (const print of prints) press(height, n, print)
  const out = Buffer.alloc(n * n * 3)
  for (let i = 0; i < n * n; i++) {
    const here = height[i]
    const east = (i + 1) % n > 0 ? height[i + 1] : 0
    const north = i + n < n * n ? height[i + n] : 0
    out.set([encode((east - here) / texel), encode((north - here) / texel), clamp(255 * (here < 0 ? 0.72 : 1))], i * 3)
  }
  await sharp(out, { raw: { width: n, height: n, channels: 3 } }).png().toFile(target)
}
