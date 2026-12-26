import sharp from 'sharp'
import { HEIGHTS, SII_INTERSTAGE, SIVB_INTERSTAGE, TANKS, TOTAL_HEIGHT } from './saturnVProfile'

// The Saturn V's relief, for light raking across it (the Apollo 11 tour, shot as a film): laid as
// its paint is (saturnVTextures.ts: one image round the rocket, the nose at the top), a height per
// texel - 128 the skin, higher raised, lower sunk. The stringers down the skirts and interstages (the
// stages' outer frames, ribbed; their tanks smooth), the weld seams round the third stage's tank and
// the tunnel along its side (the cable and pipe fairing), the joints between the stages, and the
// four panels of the adapter round the lunar module. Their count and size follow the photos and
// drawings in outline (APPROX), not part by part.

export const RELIEF_TEXTURE = 'saturnV-relief.png'
export const RELIEF_SIZE = { width: 1024, height: 4096 }
// Where round the rocket the third stage's tunnel runs (a share of the image's width).
export const TUNNEL_AROUND = 0.69

const SKIN = 128
const SIVB_AFT_SKIRT_TOP = HEIGHTS.siiTop + 7.3
const SIVB_FORWARD_SKIRT = HEIGHTS.sivbTop - 3.1
// The adapter's fixed lower panels, 7 ft, under the four that opened.
const SLA_SPLIT = HEIGHTS.iuTop + 7 * 0.3048

// Ribbed stretches: from, to (m) and how many stringers round.
const STRINGERS: [number, number, number][] = [
  [0, TANKS.sicFuel.bottom, 160],
  [TANKS.sicFuel.top, TANKS.sicLox.bottom, 160],
  [TANKS.sicLox.top + 1.5, HEIGHTS.sicTop, 160],
  [HEIGHTS.sicTop, HEIGHTS.sicTop + SII_INTERSTAGE, 160],
  [HEIGHTS.siiTop, HEIGHTS.siiTop + SIVB_INTERSTAGE, 120],
  [HEIGHTS.siiTop + SIVB_INTERSTAGE, SIVB_AFT_SKIRT_TOP, 96],
  [SIVB_FORWARD_SKIRT, HEIGHTS.sivbTop, 96],
]
// Sunk lines round the rocket: the joints, and the welds of the third stage's tank every 2.5 m.
const JOINTS = [HEIGHTS.sicTop, HEIGHTS.sicTop + SII_INTERSTAGE, HEIGHTS.siiTop, SIVB_AFT_SKIRT_TOP, SIVB_FORWARD_SKIRT, HEIGHTS.sivbTop, HEIGHTS.iuTop, SLA_SPLIT, HEIGHTS.slaTop]
const WELDS = [SIVB_AFT_SKIRT_TOP + 2.5, SIVB_AFT_SKIRT_TOP + 5]

const row = (metres: number) => Math.round((1 - metres / TOTAL_HEIGHT) * RELIEF_SIZE.height)
const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

function stringers(heights: Uint8Array, [from, to, count]: [number, number, number]): void {
  const { width } = RELIEF_SIZE
  for (let y = row(to); y < row(from); y++) {
    for (let x = 0; x < width; x++) {
      const wave = 0.5 + 0.5 * Math.cos((2 * Math.PI * x * count) / width)
      heights[y * width + x] = SKIN + Math.round(70 * clamp01((wave - 0.4) / 0.4))
    }
  }
}

function groove(heights: Uint8Array, metres: number): void {
  const y = row(metres)
  heights.fill(SKIN - 70, (y - 1) * RELIEF_SIZE.width, (y + 1) * RELIEF_SIZE.width)
}

// The tunnel: 0.4 m wide, rounded, from the aft skirt to the forward skirt.
function tunnel(heights: Uint8Array): void {
  const { width } = RELIEF_SIZE
  const half = (0.4 / (2 * Math.PI * 3.302)) * width * 0.5
  const middle = TUNNEL_AROUND * width
  for (let y = row(SIVB_FORWARD_SKIRT); y < row(SIVB_AFT_SKIRT_TOP); y++) {
    for (let x = Math.floor(middle - half); x <= Math.ceil(middle + half); x++) {
      const d = Math.abs(x - middle) / half
      if (d <= 1) heights[y * width + x] = SKIN + Math.round(80 * Math.cos((d * Math.PI) / 2))
    }
  }
}

// The adapter's four panels: seams between them, in the middles of the paint's quarters.
function adapterSeams(heights: Uint8Array): void {
  const { width } = RELIEF_SIZE
  for (let y = row(HEIGHTS.slaTop); y < row(HEIGHTS.iuTop); y++) {
    for (const quarter of [0, 1, 2, 3]) {
      const x = Math.round((quarter / 4 + 1 / 8) * width)
      heights.fill(SKIN - 70, y * width + x - 1, y * width + x + 2)
    }
  }
}

export function reliefHeights(): Uint8Array {
  const heights = new Uint8Array(RELIEF_SIZE.width * RELIEF_SIZE.height).fill(SKIN)
  for (const stretch of STRINGERS) stringers(heights, stretch)
  tunnel(heights)
  adapterSeams(heights)
  for (const metres of [...JOINTS, ...WELDS]) groove(heights, metres)
  return heights
}

export function reliefTexture(): Promise<Buffer> {
  const { width, height } = RELIEF_SIZE
  return sharp(Buffer.from(reliefHeights()), { raw: { width, height, channels: 1 } }).png({ compressionLevel: 9 }).toBuffer()
}
