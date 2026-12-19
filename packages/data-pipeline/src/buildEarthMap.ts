import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp, { type OverlayOptions } from 'sharp'

// Earth's maps from NASA's Blue Marble Next Generation (July, cloud free; NASA Earth Observatory,
// public domain), fetched from NASA GIBS as eight tiles of 90 x 90 degrees and put together:
// - textures/earth-8k.jpg at 8192 x 4096 - some 5 km a pixel, sharp enough for the Apollo tour's
//   low orbits (it loads it when it starts; Solar System Scope's former 2k map was a blur from
//   190 km up);
// - textures/earth.jpg at 2048 x 1024, what the app starts with: light enough for software
//   rendering (CI's) to mipmap in time, as the Moon's 4k map is. The maps
// runs from 180 degrees west at its left edge and the north pole at its top, as before. Tiles are
// kept in cache/earth-map (not committed).

const HERE = dirname(fileURLToPath(import.meta.url))
const CACHE = join(HERE, '../cache/earth-map')
const TEXTURES = join(HERE, '../../app/public/textures')
const TILE = 2048
// Blue Marble's oceans are near black and its land dark, as the satellites saw them: lifted a
// little so Earth is not a dark ball beside the rest of the app's bodies - brighter, and the deep
// sea a little bluer (added to red, green and blue).
const BRIGHTER = 1.25
const DEEP_SEA = [3, 8, 18]
sharp.cache(false)

function tileUrl(column: number, row: number): string {
  const [west, north] = [-180 + column * 90, 90 - row * 90]
  const query = new URLSearchParams({ SERVICE: 'WMS', REQUEST: 'GetMap', VERSION: '1.3.0', CRS: 'EPSG:4326', FORMAT: 'image/jpeg', LAYERS: 'BlueMarble_NextGeneration', BBOX: `${north - 90},${west},${north},${west + 90}`, WIDTH: String(TILE), HEIGHT: String(TILE) })
  return `https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?${query}`
}

async function tile(column: number, row: number): Promise<string> {
  const file = join(CACHE, `bmng-${column}-${row}.jpg`)
  if (existsSync(file)) return file
  const response = await fetch(tileUrl(column, row))
  if (!response.ok || !response.headers.get('content-type')?.startsWith('image/jpeg')) throw new Error(`GIBS tile ${column},${row}: ${response.status} ${response.headers.get('content-type')}`)
  writeFileSync(file, Buffer.from(await response.arrayBuffer()))
  return file
}

async function main(): Promise<void> {
  mkdirSync(CACHE, { recursive: true })
  const tiles: OverlayOptions[] = []
  for (let row = 0; row < 2; row++) {
    for (let column = 0; column < 4; column++) tiles.push({ input: await tile(column, row), left: column * TILE, top: row * TILE })
  }
  const map = await sharp({ create: { width: 4 * TILE, height: 2 * TILE, channels: 3, background: '#000' } }).composite(tiles).png().toBuffer()
  const lifted = await sharp(map).linear([BRIGHTER, BRIGHTER, BRIGHTER], DEEP_SEA).png().toBuffer()
  await sharp(lifted).jpeg({ quality: 86, mozjpeg: true }).toFile(join(TEXTURES, 'earth-8k.jpg'))
  await sharp(lifted).resize(2048, 1024).jpeg({ quality: 88, mozjpeg: true }).toFile(join(TEXTURES, 'earth.jpg'))
  console.log(`earth: 8192 x 4096 and 2048 x 1024 -> ${TEXTURES}`)
}

await main()
