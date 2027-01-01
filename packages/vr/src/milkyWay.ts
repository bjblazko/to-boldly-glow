import sharp from 'sharp'
import { ASSETS, PUBLIC } from './assets'

// The Milky Way as the six sides of a cube, three by two: looking a direction up in it costs the
// headset one step, where the painting's own projection needs an arc tangent and an arc sine for
// every point of the sky.

const SIDE = 1024
// The directions through a side's point, x and y from -1 to 1 (right and down): +x, -x, +y, -y, +z, -z.
const SIDES: ((x: number, y: number) => [number, number, number])[] = [
  (x, y) => [1, -y, -x],
  (x, y) => [-1, -y, x],
  (x, y) => [x, 1, y],
  (x, y) => [x, -1, -y],
  (x, y) => [x, -y, 1],
  (x, y) => [-x, -y, -1],
]

// Where the painting shows a direction (0 to 1): the galactic centre in its middle, north above.
export function paintedAt([x, y, z]: readonly [number, number, number]): [number, number] {
  return [Math.atan2(y, x) / (2 * Math.PI) + 0.5, 0.5 - Math.asin(z / Math.hypot(x, y, z)) / Math.PI]
}

interface Painting {
  data: Buffer
  width: number
  height: number
}

// The painting's colour between its points.
function colourAt({ data, width, height }: Painting, [u, v]: [number, number], channel: number): number {
  const [x, y] = [u * width - 0.5, Math.min(height - 1, Math.max(0, v * height - 0.5))]
  const [left, top] = [Math.floor(x), Math.floor(y)]
  const at = (column: number, row: number) => data[(Math.min(row, height - 1) * width + ((column + width) % width)) * 3 + channel]
  const across = (row: number) => at(left, row) * (1 - x + left) + at(left + 1, row) * (x - left)
  return across(top) * (1 - y + top) + across(top + 1) * (y - top)
}

export async function writeMilkyWay(): Promise<void> {
  const { data, info } = await sharp(`${PUBLIC}sky/milkyWay.jpg`).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const painting = { data, width: info.width, height: info.height }
  const cube = Buffer.alloc(SIDE * 3 * SIDE * 2 * 3)
  SIDES.forEach((through, side) => {
    const [column, row] = [(side % 3) * SIDE, Math.floor(side / 3) * SIDE]
    for (let i = 0; i < SIDE * SIDE; i++) {
      const [x, y] = [i % SIDE, Math.floor(i / SIDE)]
      const place = paintedAt(through((2 * x + 1) / SIDE - 1, (2 * y + 1) / SIDE - 1))
      const to = ((row + y) * SIDE * 3 + column + x) * 3
      for (let channel = 0; channel < 3; channel++) cube[to + channel] = Math.round(colourAt(painting, place, channel))
    }
  })
  await sharp(cube, { raw: { width: SIDE * 3, height: SIDE * 2, channels: 3 } }).png().toFile(`${ASSETS}textures/milkyWay.png`)
}
