import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { PICTURES, type DegreeBox, type MetreBox } from './apollo/launch/launchImagery'
import { retouch, type Patch } from './apollo/launch/retouch'

type Point = [number, number]

// The app's maps of the ground round pad 39A (apollo/launch/launchImagery.ts), from the pictures
// fetch-launch-imagery downloaded: what was built there after 1969 taken out (retouch.ts), the
// aerial ones' ocean beyond their survey filled from the satellite's, all written to
// public/data/apollo11 with launch-imagery.json saying where each lies.

const HERE = dirname(fileURLToPath(import.meta.url))
const CACHE = join(HERE, '../cache/launch-imagery')
const OUT = join(HERE, '../../app/public/data/apollo11')
sharp.cache(false)

// Pad 39A today (m from the picture's middle, the pad's given place; its launch mount 1 m east and
// 14 m south of it).
const PAD_PATCHES: Patch[] = [
  // SpaceX's tower on the Shuttle's fixed service structure, its shadow, the crew arm: the hardstand
  // given its north half back - the flame trench's south half mirrored across the mount.
  { what: 'fixed service structure', outline: [[-62, -6], [28, -6], [28, 30], [10, 60], [10, 118], [-62, 118]], from: { mirrorNorth: -14 }, feather: 6 },
  // The Starship launch site east of the pad: its tower, tanks, cranes, buildings - the pad's west
  // half mirrored over (the pad was laid out alike on either side).
  { what: 'Starship launch site', outline: [[92, -180], [390, -180], [390, 140], [300, 300], [230, 300], [150, 200], [92, 140]], from: { mirrorEast: 1 }, feather: 14 },
  // The horizontal integration facility on the crawlerway south of the pad, its car parks, the
  // building beside it: the crawlerway and the grass beside it from further north.
  { what: 'hangar on the crawlerway', outline: [[-40, -402], [36, -402], [36, -580], [-40, -580]], from: { shift: [0, 160] }, feather: 5 },
  { what: 'car park west of it', outline: [[-70, -412], [-38, -412], [-38, -565], [-70, -565]], from: { shift: [0, 150] }, feather: 6 },
  { what: 'building east of it', outline: [[42, -425], [105, -425], [105, -490], [42, -490]], from: { shift: [0, 120] }, feather: 6 },
]

// The Cape round it: the Shuttle Landing Facility (1976) and a solar farm, given scrub and marsh
// from beside them.
const RUNWAY = { from: [-10_405, 3_222] as Point, to: [-7_488, -1_835] as Point }
const CAPE_PATCHES: Patch[] = [
  { what: 'Shuttle Landing Facility', outline: runwayOutline(), from: { shift: [-866, -500] }, feather: 60 },
  { what: 'its apron', outline: [[-7_900, -350], [-6_950, -350], [-6_950, -1_450], [-7_900, -1_450]], from: { shift: [0, 1_700] }, feather: 60 },
  { what: 'solar farm', outline: [[-7_850, -6_950], [-5_800, -6_950], [-5_800, -9_200], [-7_850, -9_200]], from: { shift: [-2_300, 0] }, feather: 80 },
]

// The runway, its taxiways and buildings beside it (east of it), its ends and a margin.
function runwayOutline(): Point[] {
  const [a, b] = [RUNWAY.from, RUNWAY.to]
  const length = Math.hypot(b[0] - a[0], b[1] - a[1])
  const d = [(b[0] - a[0]) / length, (b[1] - a[1]) / length]
  const n = [-d[1], d[0]].map((v) => -v)
  const at = (p: Point, along: number, across: number): Point => [p[0] + d[0] * along + n[0] * across, p[1] + d[1] * along + n[1] * across]
  return [at(a, -350, -200), at(a, -350, 420), at(b, 300, 420), at(b, 300, -200)]
}

async function raw(file: string, size?: number): Promise<Buffer> {
  const image = sharp(readFileSync(join(CACHE, file)))
  return (size ? image.resize(size, size) : image).removeAlpha().raw().toBuffer()
}

// The aerial picture's area outside the survey (black) given the satellite's view of it, faded in.
async function filled(image: Buffer, box: MetreBox, coast: { buffer: Buffer; box: DegreeBox }): Promise<Buffer> {
  const { side, pixels } = box
  const metresPerDegree = { latitude: 110_829.3, longitude: 97_803.9 }
  const [lat0, lon0] = [(coast.box.north + coast.box.south) / 2, (coast.box.west + coast.box.east) / 2]
  const crop = {
    left: Math.round(((-side / 2 / metresPerDegree.longitude + lon0 - coast.box.west) / (coast.box.east - coast.box.west)) * coast.box.width),
    top: Math.round(((coast.box.north - lat0 - side / 2 / metresPerDegree.latitude) / (coast.box.north - coast.box.south)) * coast.box.height),
    width: Math.round(((side / metresPerDegree.longitude) / (coast.box.east - coast.box.west)) * coast.box.width),
    height: Math.round(((side / metresPerDegree.latitude) / (coast.box.north - coast.box.south)) * coast.box.height),
  }
  const under = await sharp(coast.buffer, { raw: { width: coast.box.width, height: coast.box.height, channels: 3 } }).extract(crop).resize(pixels, pixels, { kernel: 'cubic' }).blur(2).raw().toBuffer()
  // The ocean: outside the survey, or the shallows' green-blue; faded into the satellite's darker
  // blue over the first 2 km from the shore (the lagoons, brown, stay as surveyed).
  const sea = Buffer.alloc(pixels * pixels)
  for (let i = 0; i < sea.length; i++) {
    const [r, g, b] = [image[i * 3], image[i * 3 + 1], image[i * 3 + 2]]
    sea[i] = r + g + b < 60 || (g - r > 22 && b - r > 12) ? 0 : 255
  }
  const sigma = (900 / side) * pixels
  const land = await sharp(sea, { raw: { width: pixels, height: pixels, channels: 1 } }).blur(sigma).extractChannel(0).raw().toBuffer()
  const out = Buffer.from(image)
  for (let i = 0; i < sea.length; i++) {
    if (sea[i]) continue
    const empty = image[i * 3] + image[i * 3 + 1] + image[i * 3 + 2] < 12
    const a = empty ? 1 : Math.max(0, 1 - (land[i] / 255) * 3)
    for (let c = 0; c < 3; c++) out[i * 3 + c] = Math.round(image[i * 3 + c] * (1 - a) + under[i * 3 + c] * a)
  }
  return out
}

async function main(): Promise<void> {
  mkdirSync(OUT, { recursive: true })
  const [pad, cape, coast, ocean] = PICTURES
  const coastBox = coast.box as DegreeBox
  const coastRaw = { buffer: await sharp(readFileSync(join(CACHE, 'coast.jpg'))).removeAlpha().raw().toBuffer(), box: coastBox }
  const padBox = pad.box as MetreBox
  const capeBox = cape.box as MetreBox
  const write = (name: string, buffer: Buffer, width: number, height: number, quality: number) =>
    sharp(buffer, { raw: { width, height, channels: 3 } }).jpeg({ quality, mozjpeg: true }).toFile(join(OUT, `launch-${name}.jpg`))
  const padImage = await retouch(await raw('pad.jpg'), { side: padBox.side, pixels: padBox.pixels }, PAD_PATCHES)
  await write('pad', padImage, padBox.pixels, padBox.pixels, 82)
  const capeImage = await filled(await retouch(await raw('cape.jpg'), { side: capeBox.side, pixels: capeBox.pixels }, CAPE_PATCHES), capeBox, coastRaw)
  await write('cape', capeImage, capeBox.pixels, capeBox.pixels, 82)
  await sharp(readFileSync(join(CACHE, 'coast.jpg'))).jpeg({ quality: 85, mozjpeg: true }).toFile(join(OUT, 'launch-coast.jpg'))
  await sharp(readFileSync(join(CACHE, 'ocean.jpg'))).jpeg({ quality: 85, mozjpeg: true }).toFile(join(OUT, 'launch-ocean.jpg'))
  const description = {
    // Where the rocket stood in the pictures' metres (east, north of their middle).
    mount: [1, -14],
    pictures: PICTURES.map(({ name, box }) => ({ name, file: `launch-${name}.jpg`, ...(box.kind === 'metres' ? { side: box.side } : { west: box.west, south: box.south, east: box.east, north: box.north }) })),
  }
  writeFileSync(join(OUT, 'launch-imagery.json'), JSON.stringify(description, null, 2) + '\n')
}

await main()
