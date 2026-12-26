import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { apollo11Trajectory } from '../../app/src/missions/apollo11/apollo11Trajectory'
import { Apollo11Scene } from '../../app/src/missions/apollo11/apollo11Scene'
import { bouldersModel, type BoulderGround } from '../../app/src/missions/apollo11/boulders'
import { boulderField, craterField, random, type Boulder } from '../../app/src/missions/apollo11/craterField'
import { figurePose } from '../../app/src/missions/apollo11/evaMotion'
import { PART_OF, type ItemPart } from '../../app/src/missions/apollo11/evaItemMotion'
import { boneMatrices } from '../../app/src/missions/apollo11/evaSkeleton'
import type { Bone } from '../../app/src/missions/apollo11/evaBones'
import { CREW, crewAt, footprints, ITEM_PLACES, itemShown, type EvaItem } from '../../app/src/missions/apollo11/evaTimeline'
import type { TerrainTile } from '../../app/src/missions/apollo11/tranquilityTerrain'
import { readModelBinary, type ModelData, type ModelDescription } from '../../app/src/spacecraft/modelFile'
import { FLOATS_PER_STAR_INSTANCE, starInstances } from '../../app/src/starfield/starAppearance'
import { GlbScene, partsOf } from './glb'
import { groundHeight, groundSectors, smallCraters, sunShows, type HeightAt } from './ground'
import { footprintSlopes, PRINTS, regolithSlopes } from './groundTextures'
import { writeImportSettings } from './importSettings'
import { fromMoon, MOMENT, SITE, skyAt, yaw } from './siteFrame'

// Writes the headset scene's assets for Godot (godot/assets, not in git) out of the web app's own:
// Tranquility Base at the moment of Aldrin's salute.

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url))
const PUBLIC = path('../../app/public/')
const ASSETS = path('../godot/assets/')
// Heights for walking: a grid of this many points a side, this far apart (m), round the site.
const WALK = { points: 401, spacing: 0.25 }
const FRAMES_A_SECOND = 8

const bytes = (file: string): ArrayBuffer => {
  const data = readFileSync(PUBLIC + file)
  return data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer
}
const json = <T>(file: string) => JSON.parse(readFileSync(PUBLIC + file, 'utf8')) as T
const model = (name: string): ModelData => readModelBinary(json<ModelDescription>(`models/${name}.json`), bytes(`models/${name}.bin`))

function sceneThen(): Apollo11Scene {
  const file = (name: string) => bytes(`data/apollo11/${name}.bin`)
  const scene = new Apollo11Scene(apollo11Trajectory({ ascent: file('ascent'), translunar: file('translunar'), lunar: file('lunar'), eagle: file('eagle'), transearth: file('transearth'), moon: file('moon') }))
  scene.setMoment(MOMENT.from, 'eagle')
  return scene
}

function spotOf(crew: (typeof CREW)[number]) {
  const state = crewAt(crew, MOMENT.from + 1)
  if (!state || !('east' in state)) throw new Error(`${crew} is not on the ground`)
  return state
}

async function writeEagle(): Promise<void> {
  const lm = model('eagle/lm')
  // What shows from outside: not the insides, nor the lesson's figure for scale.
  const shown = lm.description.assemblies.map(({ id, kind }) => kind !== 'inside' && id !== 'person')
  const scene = new GlbScene()
  scene.add('eagle', partsOf(lm, (assembly) => shown[assembly]))
  await scene.write(`${ASSETS}eagle.glb`)
}

async function writeItems(heightAt: HeightAt): Promise<void> {
  const items = model('eva/items')
  const scene = new GlbScene()
  const ids = items.description.assemblies.map(({ id }) => PART_OF[id as ItemPart])
  for (const item of Object.keys(ITEM_PLACES) as EvaItem[]) {
    if (!itemShown(item, MOMENT.from)) continue
    const { east, north, facing } = ITEM_PLACES[item]
    const node = scene.add(item, partsOf(items, (assembly) => ids[assembly] === item))
    node.setTranslation([east, heightAt(east, north), -north]).setRotation([0, Math.sin(yaw(facing) / 2), 0, Math.cos(yaw(facing) / 2)])
  }
  await scene.write(`${ASSETS}items.glb`)
}

// Armstrong and Aldrin, each bone a node, moving as the web app moves them; and a pair of forearms
// for the player's own hands (the wrist at the origin, the fingers toward -Z).
async function writeCrew(): Promise<void> {
  const figure = model('eva/astronaut')
  const bones = figure.description.assemblies.map(({ id }) => id as Bone)
  const frames = Array.from({ length: MOMENT.seconds * FRAMES_A_SECOND + 1 }, (_, i) => i)
  for (const [who, crew] of CREW.entries()) {
    const scene = new GlbScene()
    const nodes = bones.map((bone, assembly) => scene.add(bone, partsOf(figure, (a) => a === assembly)))
    const poses = frames.map((frame) => {
      const get = MOMENT.from + frame / FRAMES_A_SECOND
      const state = crewAt(crew, get)
      if (!state) throw new Error(`${crew} is not out`)
      return boneMatrices(figurePose(state, get, who))
    })
    scene.animate('stand', nodes, frames.map((frame) => frame / FRAMES_A_SECOND), (frame, node) => poses[frame][bones[node]])
    await scene.write(`${ASSETS}${crew}.glb`)
  }
  const hands = new GlbScene()
  for (const [name, bone] of [['left', 'forearmL'], ['right', 'forearmR']] as const) {
    const assembly = bones.indexOf(bone)
    const parts = partsOf(figure, (a) => a === assembly, ([x, y, z]) => [x - (name === 'left' ? 0.25 : -0.25), y - 0.87, z])
    // Hanging down in the figure's frame, so turned a quarter about x: down becomes ahead.
    hands.add(name, parts).setRotation([Math.SQRT1_2, 0, 0, Math.SQRT1_2])
  }
  await hands.write(`${ASSETS}hands.glb`)
}

// Stones too small for the web app's camera but under one's nose in the headset.
function pebbles(clear: readonly (readonly [number, number])[]): Boulder[] {
  const next = random(1969072)
  const stones: Boulder[] = []
  while (stones.length < 620) {
    const [angle, r] = [next() * Math.PI * 2, 2 + next() ** 0.8 * 24]
    const [east, north] = [Math.cos(angle) * r, Math.sin(angle) * r]
    if (clear.some(([e, n]) => Math.hypot(east - e, north - n) < 0.5)) continue
    stones.push({ east, north, size: 0.015 + next() ** 5 * 0.13, seed: Math.floor(next() * 1e9), turn: next() * Math.PI * 2 })
  }
  return stones
}

async function writeGround(tile: TerrainTile, heightAt: HeightAt, toSun: [number, number, number], clear: [number, number][]): Promise<void> {
  const scene = new GlbScene()
  groundSectors(tile, heightAt, toSun).forEach((mesh, i) => scene.add(`sector${i}`, [{ material: 'ground', mesh }]))
  await scene.write(`${ASSETS}ground.glb`)

  const near = boulderField(craterField()).filter(({ east, north, size }) => Math.hypot(east, north) < 20 + size * 200 && clear.every(([e, n]) => Math.hypot(east - e, north - n) > size + 0.6))
  await writeStones('rocks', near, { ...SITE, heightAt, bounds: tile.bounds }, toSun)
  await writeStones('pebbles', pebbles(clear), { ...SITE, heightAt, bounds: tile.bounds }, toSun)
}

async function writeStones(name: string, stones: Boulder[], ground: BoulderGround & { heightAt: HeightAt }, toSun: [number, number, number]): Promise<void> {
  const mesh = partsOf(bouldersModel(stones, ground), () => true, fromMoon)[0].mesh
  mesh.normals = mesh.normals.flatMap((_, i, n) => (i % 3 === 0 ? fromMoon(n.slice(i, i + 3)) : []))
  mesh.colors = mesh.positions.flatMap((x, i, p) => {
    if (i % 3 !== 0) return []
    const sun = sunShows(ground.heightAt, toSun, [x, -p[i + 2]])
    return [sun, sun, sun, 1]
  })
  const scene = new GlbScene()
  scene.add(name, [{ material: name, mesh }])
  await scene.write(`${ASSETS}${name}.glb`)
}

function writeStars(fromEcliptic: (v: readonly number[]) => number[]): number {
  const stars = starInstances(new Float32Array(bytes('stars/starCatalog.bin')))
  const out: number[] = []
  for (let i = 0; i < stars.length; i += FLOATS_PER_STAR_INSTANCE) {
    const [x, y, z, ...look] = stars.subarray(i, i + 7)
    // The catalogue's novae and lost objects have no place: all at right ascension and declination 0.
    if (x === 1 && y === 0 && z === 0) continue
    out.push(...fromEcliptic([x, y, z]), ...look)
  }
  writeFileSync(`${ASSETS}stars.bin`, new Float32Array(out))
  return out.length / 7
}

function writeWalkHeights(heightAt: HeightAt): void {
  const { points, spacing } = WALK
  const half = ((points - 1) * spacing) / 2
  const heights = new Float32Array(points * points)
  for (let row = 0; row < points; row++) for (let column = 0; column < points; column++) heights[row * points + column] = heightAt(column * spacing - half, half - row * spacing)
  writeFileSync(`${ASSETS}walk-heights.bin`, heights)
}

const TEXTURES = [
  ...['redfoil', 'silverfo', 'goldfoil', 'lmdcs', 'quads', 'sps', 'plaque', 'lmasc', 'rcs', 'silverfokapton', 'aes_rad'].map((name) => `models/eagle/nassp/${name}.jpg`),
  'models/eagle/nassp/palette.png',
  'models/eagle/lm-palette.png',
  'models/eva/flag.png',
  'data/apollo11/terrain/tranquility-albedo.jpg',
  'sky/milkyWay.jpg',
  'textures/earth.jpg',
]
const CLIPS = { eagle: 'lessons/eagle/whole', flag: 'tours/apollo11/flag', ladder: 'tours/apollo11/moonwalk', landing: 'tours/apollo11/landing' }

function copyAssets(): void {
  for (const file of TEXTURES) copyFileSync(PUBLIC + file, `${ASSETS}textures/${file.split('/').pop()}`)
  copyFileSync(`${PUBLIC}models/eva/palette.png`, `${ASSETS}textures/eva-palette.png`)
  for (const [name, clip] of Object.entries(CLIPS)) copyFileSync(`${PUBLIC}narration/lyra/de/${clip}.mp3`, `${ASSETS}audio/${name}.mp3`)
}

function emptyAssets(): void {
  rmSync(ASSETS, { recursive: true, force: true })
  for (const folder of ['', 'textures', 'audio']) mkdirSync(ASSETS + folder, { recursive: true })
  copyAssets()
}

// The ground's height, and the places kept clear of craters and stones.
function groundOf(tile: TerrainTile, spots: { east: number; north: number }[]): { heightAt: HeightAt; clear: [number, number][] } {
  const raw = new Uint16Array(bytes('data/apollo11/terrain/tranquility-heights.bin'))
  const things = Object.values(ITEM_PLACES)
  const clear = [...spots, ...things].map(({ east, north }): [number, number] => [east, north])
  return { heightAt: groundHeight(tile, raw, smallCraters(clear)), clear }
}

async function main(): Promise<void> {
  emptyAssets()
  const { fromEcliptic, ...sky } = skyAt(sceneThen())
  const tile = json<TerrainTile>('data/apollo11/terrain/tranquility.json')
  const crew = CREW.map((who) => ({ who, ...spotOf(who) }))
  const { heightAt, clear } = groundOf(tile, crew)

  await Promise.all([writeEagle(), writeItems(heightAt), writeCrew(), writeGround(tile, heightAt, sky.toSun, clear)])
  await regolithSlopes(`${PUBLIC}data/apollo11/terrain/regolith-detail.png`, `${ASSETS}textures/regolith-slopes.png`)
  await footprintSlopes(footprints().filter(({ get }) => get <= MOMENT.from), `${ASSETS}textures/footprints.png`)
  writeWalkHeights(heightAt)
  const site = {
    ...sky,
    stars: writeStars(fromEcliptic),
    walk: WALK,
    prints: PRINTS,
    crew: crew.map(({ who, east, north, facing }) => ({ who, at: [east, heightAt(east, north), -north], yaw: yaw(facing) })),
    eagleYaw: yaw(270),
  }
  writeFileSync(`${ASSETS}site.json`, JSON.stringify(site, null, 1))
  writeImportSettings(ASSETS)
  const degrees = (y: number) => ((Math.asin(y) * 180) / Math.PI).toFixed(1)
  console.log(`Sun ${degrees(sky.toSun[1])} degrees up, Earth ${degrees(sky.toEarth[1])}; ${site.stars} stars`)
}

await main()
