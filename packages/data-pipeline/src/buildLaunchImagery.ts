import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { METRES_PER_DEGREE, PICTURES, type DegreeBox, type MetreBox } from './apollo/launch/launchImagery'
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

// The satellite's picture of a metre box, at its size.
async function satelliteUnder(box: MetreBox, coast: { buffer: Buffer; box: DegreeBox }): Promise<Buffer> {
  const { side, pixels } = box
  const degrees = { longitude: coast.box.east - coast.box.west, latitude: coast.box.north - coast.box.south }
  const [lat0, lon0] = [(coast.box.north + coast.box.south) / 2, (coast.box.west + coast.box.east) / 2]
  const span = { longitude: side / METRES_PER_DEGREE.longitude, latitude: side / METRES_PER_DEGREE.latitude }
  const crop = {
    left: Math.round(((lon0 - span.longitude / 2 - coast.box.west) / degrees.longitude) * coast.box.width),
    top: Math.round(((coast.box.north - lat0 - span.latitude / 2) / degrees.latitude) * coast.box.height),
    width: Math.round((span.longitude / degrees.longitude) * coast.box.width),
    height: Math.round((span.latitude / degrees.latitude) * coast.box.height),
  }
  return sharp(coast.buffer, { raw: { width: coast.box.width, height: coast.box.height, channels: 3 } }).extract(crop).resize(pixels, pixels, { kernel: 'cubic' }).blur(2).raw().toBuffer()
}

// The ocean (outside the survey, dark, or the shallows' green-blue) as 0, the rest 255.
function landMask(image: Buffer): Buffer {
  const land = Buffer.alloc(image.length / 3)
  for (let i = 0; i < land.length; i++) {
    const [r, g, b] = [image[i * 3], image[i * 3 + 1], image[i * 3 + 2]]
    land[i] = r + g + b < 60 || (g - r > 22 && b - r > 12) ? 0 : 255
  }
  return land
}

// The aerial picture's ocean given the satellite's darker blue, faded in over the first 2 km from the
// shore; outside the survey wholly (the lagoons, brown, stay as surveyed).
async function filled(image: Buffer, box: MetreBox, coast: { buffer: Buffer; box: DegreeBox }): Promise<Buffer> {
  return fadedInto(image, box, await satelliteUnder(box, coast), 900)
}

// The aerial picture's ocean faded into `under` over `metres` from the shore.
async function fadedInto(image: Buffer, box: MetreBox, under: Buffer, metres: number): Promise<Buffer> {
  const land = landMask(image)
  const near = await sharp(land, { raw: { width: box.pixels, height: box.pixels, channels: 1 } }).blur((metres / box.side) * box.pixels).extractChannel(0).raw().toBuffer()
  const out = Buffer.from(image)
  for (let i = 0; i < land.length; i++) {
    if (land[i]) continue
    const a = image[i * 3] + image[i * 3 + 1] + image[i * 3 + 2] < 12 ? 1 : Math.max(0, 1 - (near[i] / 255) * 3)
    for (let c = 0; c < 3; c++) out[i * 3 + c] = Math.round(image[i * 3 + c] * (1 - a) + under[i * 3 + c] * a)
  }
  return out
}

// The region's sea given the open sea's dark blue, the shallows' green-blue fading into it over some
// kilometres from the shore (the survey ends in steps off the coast): the app draws the water
// itself, the satellite's would bring its clouds.
function seaFilled(image: Buffer, box: MetreBox): Promise<Buffer> {
  const sea = Buffer.alloc(image.length)
  for (let i = 0; i < sea.length; i += 3) sea.set([6, 22, 40], i)
  return fadedInto(image, box, sea, 5000)
}

// The region 64 km round: the Cape's retouching (its runway and solar farm lie in it too), the sea
// given its colour.
async function buildRegion(box: MetreBox): Promise<void> {
  const image = await seaFilled(await retouch(await raw('region.jpg'), { side: box.side, pixels: box.pixels }, CAPE_PATCHES), box)
  await writeJpeg('region', image, { width: box.pixels, height: box.pixels })
}

const writeJpeg = (name: string, buffer: Buffer, size: { width: number; height: number }) =>
  sharp(buffer, { raw: { ...size, channels: 3 } }).jpeg({ quality: 82, mozjpeg: true }).toFile(join(OUT, `launch-${name}.jpg`))

async function main(): Promise<void> {
  mkdirSync(OUT, { recursive: true })
  const [pad, cape, region, coast] = PICTURES
  const coastBox = coast.box as DegreeBox
  const coastRaw = { buffer: await sharp(readFileSync(join(CACHE, 'coast.jpg'))).removeAlpha().raw().toBuffer(), box: coastBox }
  const padBox = pad.box as MetreBox
  const capeBox = cape.box as MetreBox
  const padImage = await retouch(await raw('pad.jpg'), { side: padBox.side, pixels: padBox.pixels }, PAD_PATCHES)
  await writeJpeg('pad', padImage, { width: padBox.pixels, height: padBox.pixels })
  const capeImage = await filled(await retouch(await raw('cape.jpg'), { side: capeBox.side, pixels: capeBox.pixels }, CAPE_PATCHES), capeBox, coastRaw)
  await writeJpeg('cape', capeImage, { width: capeBox.pixels, height: capeBox.pixels })
  await buildRegion(region.box as MetreBox)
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
