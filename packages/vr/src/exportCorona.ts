import sharp from 'sharp'
import { coronaStructure } from '../../app/src/sunCorona/coronaStructure'
import { ASSETS } from './assets'
import { random } from '../../app/src/missions/apollo11/craterField'

// The Sun's corona as the web app draws it (sunCorona/coronaShader.ts: the K corona's fall, helmet
// streamers, fine rays), worked out once from one side: a headset cannot afford it at every pixel.
// Red holds the corona, green the hydrogen's light (chromosphere, prominences), as square roots.
const SIZE = 2048
export const REACH = 6

interface Feature {
  // Where it shows round the Sun (radians), and how much of it lies across the line of sight.
  angle: number
  across: number
}

// Seen along the Sun's own y: x to the right, its pole (z) up.
function seen([x, , z]: readonly number[]): Feature {
  return { angle: Math.atan2(z, x), across: Math.hypot(x, z) }
}

const smooth = (from: number, to: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)))
  return t * t * (3 - 2 * t)
}
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const turned = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle))

function ringNoise(seed: number): (at: number) => number {
  const next = random(seed)
  const table = Float32Array.from({ length: 1024 }, () => next())
  return (at) => {
    const i = Math.floor(at)
    return mix(table[i & 1023], table[(i + 1) & 1023], smooth(0, 1, at - i))
  }
}

const { streamers, prominences } = coronaStructure()
const STREAMERS = streamers.map((one) => ({ ...one, ...seen(one.direction) }))
const PROMINENCES = prominences.map((one) => ({ ...one, ...seen(one.direction) }))
const coarse = ringNoise(5)
const fine = ringNoise(6)

const kCorona = (b: number) => (0.0532 * b ** -2.5 + 1.425 * b ** -7 + 2.565 * b ** -17) ** 0.6

function streamerLight(b: number, angle: number): number {
  let sum = 0
  for (const one of STREAMERS) {
    const shortened = Math.max(one.across, 0.2)
    const r = b / shortened
    const half = (one.width * mix(0.45, 0.11, smooth(1.2, 3, r)) * (1 - 0.5 * smooth(3, 7, r))) / Math.max(shortened, 0.4)
    const off = (turned(angle - one.angle) - one.bend * smooth(1.2, 4, r)) / half
    const stalk = 2 * smooth(1.5, 2.6, r) * Math.exp(-Math.max(r - 2.6, 0) / one.length)
    sum += one.strength * Math.exp(-off * off) * (0.8 * Math.exp(-((r - 1.35) ** 2) / 0.15) + stalk)
  }
  return sum
}

function coronaAt(b: number, angle: number): number {
  const polar = Math.abs(Math.sin(angle)) ** 3
  const turn = angle / (2 * Math.PI) + 0.5
  // Whole numbers of cells to a round: no seam.
  const rays = mix(1, 0.55 + 0.9 * (0.6 * coarse(turn * 150) + 0.4 * fine(turn * 440)), 0.35 + 0.4 * polar)
  const background = (1 - 0.55 * smooth(1.3, 3, b)) * (1 - 0.5 * polar)
  const raw = kCorona(b) * (background + streamerLight(b, angle)) * rays * (1 - smooth(0.6 * REACH, REACH, b))
  return raw / (1 + 0.5 * raw)
}

function hydrogenAt(b: number, angle: number): number {
  let sum = 0.8 * Math.exp(-(b - 1) / 0.006)
  for (const [i, one] of PROMINENCES.entries()) {
    const off = turned(angle - one.angle) / (one.width * 1.6)
    const flame = fine(angle * 60 + b * 40 + i * 31 + 500)
    sum += 1.6 * Math.exp(-off * off) * Math.exp(-(b - 1) / one.height) * (0.3 + flame)
  }
  return sum
}

export async function exportCorona(): Promise<void> {
  const data = Buffer.alloc(SIZE * SIZE * 3)
  const byte = (light: number) => Math.min(255, 255 * Math.sqrt(light / 2))
  for (let i = 0; i < SIZE * SIZE; i++) {
    const x = (((i % SIZE) + 0.5) / SIZE - 0.5) * 2 * REACH
    const y = (0.5 - (Math.floor(i / SIZE) + 0.5) / SIZE) * 2 * REACH
    const b = Math.max(Math.hypot(x, y), 0.985)
    if (b >= REACH) continue
    const angle = Math.atan2(y, x)
    data[i * 3] = byte(coronaAt(b, angle))
    data[i * 3 + 1] = byte(hydrogenAt(b, angle))
  }
  await sharp(data, { raw: { width: SIZE, height: SIZE, channels: 3 } }).png().toFile(`${ASSETS}textures/corona.png`)
}
