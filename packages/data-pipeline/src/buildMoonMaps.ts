import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { moonRelief, regionPixels, REGION, type HeightGrid } from './apollo/moonMaps'

// The Moon's maps from NASA's Scientific Visualization Studio CGI Moon Kit (svs.gsfc.nasa.gov/4720;
// LROC WAC colour, LOLA heights; NASA media, not under copyright in the US - credit "NASA's
// Scientific Visualization Studio"), downloaded once into cache/moon-kit (not committed):
// - textures/moon.jpg: the whole Moon at 4096 x 2048 (some 2.7 km a pixel);
// - textures/moon_bump.jpg: its heights (LOLA, 16 pixels a degree) for the body shader's relief;
// - textures/moon-8k.jpg and moon_bump-4k.jpg: the same at 8192 x 4096 (some 1.3 km a pixel) and
//   4096 x 2048, which the Apollo 11 tour loads for its views from lunar orbit;
// - data/apollo11/moon-region.jpg and moon-region-heights.bin (+ .json): the region round
//   Tranquility Base the tour flies over, its colour at some 400 m a pixel and its heights every
//   ~3.8 km, for the near view of the Moon from lunar orbit;
// - data/apollo11/moon-region-relief.jpg: the region's slopes and heights at LOLA's full 64 pixels a
//   degree (~474 m), for its shading and shadows finer than its mesh (moonRelief).

const HERE = dirname(fileURLToPath(import.meta.url))
const CACHE = join(HERE, '../cache/moon-kit')
// The heights are 16-bit grey: read as such (sharp's raw output is otherwise 8-bit sRGB, three
// channels - the region's heights were that until 2026-12-06, lying flat 10 km under the ground).
const APP = join(HERE, '../../app/public')
sharp.cache(false)

async function globalMaps(): Promise<void> {
  // 4096 x 2048: sharp enough for every view (the tour's region has its own, finer map), and light
  // enough for software rendering (CI's) to mipmap at start.
  await sharp(join(CACHE, 'lroc_color_poles_8k.tif'), { limitInputPixels: false }).resize(4096, 2048).greyscale().jpeg({ quality: 84, mozjpeg: true }).toFile(join(APP, 'textures/moon.jpg'))
  // The heights stretched over 8 bits (the shader wants relief, not metres).
  await sharp(join(CACHE, 'ldem_16_uint.tif'), { limitInputPixels: false }).resize(2048, 1024).normalise().toColourspace('b-w').jpeg({ quality: 90 }).toFile(join(APP, 'textures/moon_bump.jpg'))
  await sharp(join(CACHE, 'lroc_color_poles_8k.tif'), { limitInputPixels: false }).greyscale().jpeg({ quality: 84, mozjpeg: true }).toFile(join(APP, 'textures/moon-8k.jpg'))
  await sharp(join(CACHE, 'ldem_16_uint.tif'), { limitInputPixels: false }).resize(4096, 2048).normalise().toColourspace('b-w').jpeg({ quality: 90 }).toFile(join(APP, 'textures/moon_bump-4k.jpg'))
}

async function regionMaps(): Promise<void> {
  const out = join(APP, 'data/apollo11')
  mkdirSync(out, { recursive: true })
  const colour = regionPixels(27360, 13680)
  await sharp(join(CACHE, 'lroc_color_poles.tif'), { limitInputPixels: false }).extract(colour).greyscale().jpeg({ quality: 84, mozjpeg: true }).toFile(join(out, 'moon-region.jpg'))
  // Heights: 64 pixels a degree, every 8th (some 3.8 km), uint16 half-metres over 1727.4 km.
  const heights = regionPixels(23040, 11520)
  const step = 8
  const { data, info } = await sharp(join(CACHE, 'ldem_64_uint.tif'), { limitInputPixels: false }).extract(heights).resize(Math.round(heights.width / step), Math.round(heights.height / step), { kernel: 'cubic' }).toColourspace('grey16').raw({ depth: 'ushort' }).toBuffer({ resolveWithObject: true })
  writeFileSync(join(out, 'moon-region-heights.bin'), data)
  const relief = await regionRelief(heights, out, { raw: new Uint16Array(data.buffer, data.byteOffset, data.byteLength / 2), width: info.width, height: info.height })
  const description = {
    source: "NASA's Scientific Visualization Studio, CGI Moon Kit (svs.gsfc.nasa.gov/4720): LROC WAC colour, LOLA heights",
    bounds: REGION,
    colour: { file: 'moon-region.jpg', width: colour.width, height: colour.height },
    heights: { file: 'moon-region-heights.bin', width: info.width, height: info.height, format: 'uint16 little-endian; km from the Moon centre = 1727.4 + value / 2000' },
    relief,
  }
  writeFileSync(join(out, 'moon-region.json'), `${JSON.stringify(description, null, 2)}\n`)
  console.log(`region: colour ${colour.width} x ${colour.height}, heights ${info.width} x ${info.height}`)
}

async function regionRelief(pixels: { left: number; top: number; width: number; height: number }, out: string, coarse: HeightGrid) {
  const { data, info } = await sharp(join(CACHE, 'ldem_64_uint.tif'), { limitInputPixels: false }).extract(pixels).toColourspace('grey16').raw({ depth: 'ushort' }).toBuffer({ resolveWithObject: true })
  const { rgb } = moonRelief(new Uint16Array(data.buffer, data.byteOffset, data.byteLength / 2), info.width, info.height, coarse)
  await sharp(rgb, { raw: { width: info.width, height: info.height, channels: 3 } }).jpeg({ quality: 92, chromaSubsampling: '4:4:4' }).toFile(join(out, 'moon-region-relief.jpg'))
  return { file: 'moon-region-relief.jpg', width: info.width, height: info.height, format: 'red, green: slope east, north (byte 0..255 = -0.5..0.5); blue: height over the coarse heights sampled bilinear, (byte - 128) x 2 m' }
}

await globalMaps()
await regionMaps()
console.log('Moon maps written')
