import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { PICTURES, TILE, pictureUrl, tileCount, type Picture } from './apollo/launch/launchImagery'

// Downloads the pictures of the ground round pad 39A (apollo/launch/launchImagery.ts) into
// cache/launch-imagery, once; build-launch-imagery makes the app's maps from them.

const CACHE = join(dirname(fileURLToPath(import.meta.url)), '../cache/launch-imagery')

async function download(url: string, what: string): Promise<Buffer> {
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(url)
    const type = response.headers.get('content-type') ?? ''
    if (response.ok && type.startsWith('image/')) return Buffer.from(await response.arrayBuffer())
    if (attempt === 4) throw new Error(`${what}: ${response.status} ${type}`)
    await new Promise((resolve) => setTimeout(resolve, 5000 * attempt))
  }
}

async function picture(picture: Picture): Promise<Buffer> {
  const { box } = picture
  if (box.kind === 'degrees') return download(pictureUrl(picture), picture.name)
  const n = tileCount(box)
  const tiles = []
  for (let row = 0; row < n; row++) for (let column = 0; column < n; column++) tiles.push({ input: await download(pictureUrl(picture, column, row), `${picture.name} ${column},${row}`), left: column * TILE, top: row * TILE })
  return sharp({ create: { width: box.pixels, height: box.pixels, channels: 3, background: '#000' } }).composite(tiles).jpeg({ quality: 95 }).toBuffer()
}

async function main(): Promise<void> {
  mkdirSync(CACHE, { recursive: true })
  for (const each of PICTURES) {
    const file = join(CACHE, `${each.name}.jpg`)
    if (existsSync(file)) continue
    writeFileSync(file, await picture(each))
    console.log(`${each.name}.jpg`)
  }
}

await main()
