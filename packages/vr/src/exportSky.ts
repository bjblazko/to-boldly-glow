import sharp from 'sharp'
import { sphericalToX, sphericalToY, sphericalToZ } from '@toboldlyglow/engine'
import { AU_KM, PLANETS, SUN, type BodyDefinition } from '../../app/src/solarSystem/bodies'
import { MOONS } from '../../app/src/solarSystem/moons'
import { moonOrbitDirectionSign, moonOrbitTilt } from '../../app/src/solarSystem/moonOrbit'
import { equatorialToEclipticPoleDirection } from '../../app/src/solarSystem/poleOrientation'
import { SURFACE_MATERIALS } from '../../app/src/bodies/surfaceMaterial'
import { FLOATS_PER_STAR_INSTANCE, starInstances } from '../../app/src/starfield/starAppearance'
import { sceneToGalactic } from '../../app/src/sky/galacticFrame'
import { ASSETS, bytes, copy, picture, save, saveJson } from './assets'
import { writeMilkyWay } from './milkyWay'
import { random } from '../../app/src/missions/apollo11/craterField'

// The solar system for the worlds in space. Their frame: the ecliptic lying flat, x to the vernal
// equinox, y up (ecliptic north) - so an ecliptic (x, y, z) stands at (x, z, -y).

export const toWorld = ([x, y, z]: ArrayLike<number> & Iterable<number>): [number, number, number] => [x, z, -y]

// Every planet's way from 2000 to 2060, `STEPS` places to a round (AU, the world's axes); the app
// draws a smooth curve through them.
const FROM_DAY = 0
const TO_DAY = 60 * 365.25
const STEPS = 72
const DAYS_PER_MILLENNIUM = 365_250

export function placeAu(body: BodyDefinition, day: number): [number, number, number] {
  const T = day / DAYS_PER_MILLENNIUM
  const { longitude, latitude, distance } = body.position!
  const [l, b, r] = [longitude(T), latitude(T), distance(T)]
  return toWorld([sphericalToX(l, b, r), sphericalToY(l, b, r), sphericalToZ(l, b, r)])
}

function orbits(): { table: { id: string; step: number; first: number; count: number }[]; places: number[] } {
  const places: number[] = []
  const table = PLANETS.map((body) => {
    const step = body.siderealPeriodDays! / STEPS
    const first = places.length / 3
    // One more either side for the curve's ends, and a whole round for the slow ones' orbit lines.
    const count = Math.max(Math.ceil((TO_DAY - FROM_DAY) / step), STEPS) + 3
    for (let i = 0; i < count; i++) places.push(...placeAu(body, FROM_DAY + (i - 1) * step))
    return { id: body.id, step, first, count }
  })
  return { table, places }
}

const file = (url: string | undefined) => (url ? url.split('/').pop()! : '')

function bodies() {
  return [SUN, ...PLANETS].map((body) => ({
    id: body.id,
    radiusKm: body.radiusKm,
    size: body.compactVisualRadius,
    color: body.color,
    grey: body.grayscaleTexture ?? false,
    map: file(body.textureUrl),
    night: file(body.nightLightsUrl),
    hours: body.siderealRotationHours,
    pole: toWorld(equatorialToEclipticPoleDirection(body.poleRightAscensionDegrees, body.poleDeclinationDegrees)),
    air: body.atmosphereColor ?? [0, 0, 0],
    airStrength: body.atmosphereIntensity ?? 0,
    material: SURFACE_MATERIALS[body.id] ?? null,
  }))
}

function moons() {
  return MOONS.map((moon) => {
    const parent = PLANETS.find(({ id }) => id === moon.parentId)!
    const tilt = moonOrbitTilt(moon, parent)
    return {
      id: moon.id,
      parent: moon.parentId,
      radiusKm: moon.radiusKm,
      size: moon.compactVisualRadius,
      orbit: moon.compactOrbitVisualRadius,
      orbitKm: moon.orbitDistanceKm,
      days: moon.siderealOrbitPeriodDays * moonOrbitDirectionSign(parent),
      atEpoch: moon.orbitAngleAtEpochDegrees ?? 0,
      color: moon.color,
      grey: moon.grayscaleTexture ?? false,
      map: file(moon.textureUrl),
      material: SURFACE_MATERIALS[moon.id],
      // The orbit's plane: its two axes.
      along: toWorld([tilt[0], tilt[1], tilt[2]]),
      across: toWorld([tilt[4], tilt[5], tilt[6]]),
    }
  })
}

function writeStars(): number {
  const stars = starInstances(new Float32Array(bytes('stars/starCatalog.bin')))
  const out: number[] = []
  for (let i = 0; i < stars.length; i += FLOATS_PER_STAR_INSTANCE) {
    const [x, y, z, ...look] = stars.subarray(i, i + 7)
    // The catalogue's novae and lost objects have no place: all at right ascension and declination 0.
    if (x === 1 && y === 0 && z === 0) continue
    out.push(...toWorld([x, y, z]), ...look)
  }
  save('stars.bin', new Float32Array(out))
  return out.length / 7
}

// Earth's clouds, made up: noise on a sphere (so without a seam), stretched along the parallels and
// pulled about by itself, thicker along the equator and in the westerlies.
function noise3(seed: number): (x: number, y: number, z: number) => number {
  const next = random(seed)
  const table = Float32Array.from({ length: 4096 }, () => next())
  const at = (i: number, j: number, k: number) => table[(Math.imul(i, 73856093) ^ Math.imul(j, 19349663) ^ Math.imul(k, 83492791)) & 4095]
  const ease = (t: number) => t * t * (3 - 2 * t)
  const mix = (a: number, b: number, t: number) => a + (b - a) * t
  return (x, y, z) => {
    const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)]
    const [u, v, w] = [ease(x - i), ease(y - j), ease(z - k)]
    const layer = (n: number) => mix(mix(at(i, j, n), at(i + 1, j, n), u), mix(at(i, j + 1, n), at(i + 1, j + 1, n), u), v)
    return mix(layer(k), layer(k + 1), w)
  }
}

function cloudiness(): (x: number, y: number, z: number) => number {
  const noise = noise3(1969)
  const cloud = (x: number, y: number, z: number, octaves: number) => {
    let [sum, size, scale] = [0, 0.5, 1]
    for (let o = 0; o < octaves; o++, size *= 0.55, scale *= 2.1) sum += size * noise(x * scale + o * 17, y * scale, z * scale)
    return sum
  }
  return (x, y, z) => {
    const pull = cloud(x * 2.2 + 9, y * 2.2, z * 2.2, 3) - 0.5
    const latitude = Math.asin(z)
    const belts = 0.1 * Math.exp(-((latitude / 0.16) ** 2)) + 0.1 * Math.exp(-(((Math.abs(latitude) - 0.95) / 0.3) ** 2)) - 0.09 * Math.exp(-(((Math.abs(latitude) - 0.42) / 0.16) ** 2))
    const value = cloud(x * 3.2 + pull * 3, y * 3.2 + pull * 3, z * 6 + pull, 7) + belts
    const cover = Math.min(1, Math.max(0, (value - 0.54) / 0.3))
    return cover ** 0.8
  }
}

async function writeClouds(): Promise<void> {
  const [width, height] = [2048, 1024]
  const cover = cloudiness()
  const grey = Buffer.alloc(width * height)
  for (let row = 0; row < height; row++) {
    const latitude = Math.PI * (0.5 - (row + 0.5) / height)
    for (let column = 0; column < width; column++) {
      const longitude = ((column + 0.5) / width) * 2 * Math.PI
      grey[row * width + column] = 255 * cover(Math.cos(latitude) * Math.cos(longitude), Math.cos(latitude) * Math.sin(longitude), Math.sin(latitude))
    }
  }
  await sharp(grey, { raw: { width, height, channels: 1 } }).jpeg({ quality: 92 }).toFile(`${ASSETS}textures/clouds.jpg`)
}

export async function exportSky(): Promise<void> {
  const { table, places } = orbits()
  save('orbits.bin', new Float32Array(places))
  const g = sceneToGalactic()
  const galactic = [0, 1, 2].map((row) => toWorld([g[row], g[3 + row], g[6 + row]]))
  saveJson('sky.json', { auKm: AU_KM, stars: writeStars(), galactic, bodies: bodies(), moons: moons(), orbits: table })
  for (const { textureUrl } of [SUN, ...PLANETS, ...MOONS]) if (textureUrl && !/earth|moon/.test(textureUrl)) copy(textureUrl, textureUrl)
  await picture('textures/earth-8k.jpg', 'earth.jpg', 4096)
  await picture('textures/moon-8k.jpg', 'moon.jpg', 8192)
  copy('textures/moon_bump-4k.jpg', 'textures/moon-relief.jpg')
  copy('textures/earth_night.png', 'textures/earth_night.png')
  copy('textures/saturn_ring.png', 'textures/saturn_ring.png')
  await writeMilkyWay()
  await writeClouds()
}
