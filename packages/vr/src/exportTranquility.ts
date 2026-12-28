import type { Apollo11Scene } from '../../app/src/missions/apollo11/apollo11Scene'
import { bouldersModel, type BoulderGround } from '../../app/src/missions/apollo11/boulders'
import { dskyAt } from '../../app/src/missions/apollo11/dskyTimeline'
import { boulderField, craterField, random, type Boulder } from '../../app/src/missions/apollo11/craterField'
import type { Bone } from '../../app/src/missions/apollo11/evaBones'
import { CREW, crewAt, footprints, ITEM_PLACES } from '../../app/src/missions/apollo11/evaTimeline'
import type { TerrainTile } from '../../app/src/missions/apollo11/tranquilityTerrain'
import { ASSETS, bytes, copy, json, model, PUBLIC, save, saveJson } from './assets'
import { writeCrew, writeItems, writeLanding, writeRadio } from './exportMoonwalk'
import { GlbScene, partsOf } from './glb'
import { groundHeight, groundSectors, smallCraters, sunShows, type HeightAt } from './ground'
import { footprintSlopes, PRINTS, regolithSlopes } from './groundTextures'
import { LANDING, MOONWALK, RISING, TOUCHDOWN } from './takes'
import type { Fewer } from './simplify'
import { fromMoon, MOMENT, SITE, skyAt, yaw } from './siteFrame'

// Tranquility Base: its ground, Eagle and the sky at the moment of Aldrin's salute (who and what
// moves there: exportMoonwalk.ts).

// Heights for walking: a grid of this many points a side, this far apart (m), round the site.
const WALK = { points: 401, spacing: 0.25 }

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
  const ascent = lm.description.assemblies.findIndex(({ id }) => id === 'ascent')
  scene.add('descent', partsOf(lm, (assembly) => shown[assembly] && assembly !== ascent))
  scene.add('ascent', partsOf(lm, (assembly) => assembly === ascent))
  await scene.write(`${ASSETS}eagle.glb`)
}

// A pair of forearms for the player's own hands (the wrist at the origin, the fingers toward -Z).
async function writeHands(): Promise<void> {
  const figure = model('eva/astronaut')
  const bones = figure.description.assemblies.map(({ id }) => id as Bone)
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
  // Only the near ones cast a shadow: drawing it costs as much as drawing the stone.
  const casts = ({ east, north, size }: Boulder) => Math.hypot(east, north) < 26 && size > 0.12
  const ground: StoneGround = { ...SITE, heightAt, bounds: tile.bounds, toSun }
  await writeStones('rocks', near.filter(casts), ground)
  await writeStones('rocks-far', near.filter((stone) => !casts(stone)), ground, { ratio: 0.6, error: 0.001 })
  await writeStones('pebbles', pebbles(clear), ground, { ratio: 0.5, error: 0.0002 })
}

type StoneGround = BoulderGround & { heightAt: HeightAt; toSun: [number, number, number] }

async function writeStones(name: string, stones: Boulder[], ground: StoneGround, less?: Fewer): Promise<void> {
  const mesh = partsOf(bouldersModel(stones, ground), () => true, fromMoon)[0].mesh
  mesh.normals = mesh.normals.flatMap((_, i, n) => (i % 3 === 0 ? fromMoon(n.slice(i, i + 3)) : []))
  mesh.colors = mesh.positions.flatMap((x, i, p) => {
    if (i % 3 !== 0) return []
    const sun = sunShows(ground.heightAt, ground.toSun, [x, -p[i + 2]])
    return [sun, sun, sun, 1]
  })
  const scene = new GlbScene()
  scene.add(name, [{ material: name, mesh }])
  await scene.write(`${ASSETS}${name}.glb`, less)
}

function writeWalkHeights(heightAt: HeightAt): void {
  const { points, spacing } = WALK
  const half = ((points - 1) * spacing) / 2
  const heights = new Float32Array(points * points)
  for (let row = 0; row < points; row++) for (let column = 0; column < points; column++) heights[row * points + column] = heightAt(column * spacing - half, half - row * spacing)
  save('walk-heights.bin', heights)
}

const TEXTURES = [
  ...['redfoil', 'silverfo', 'goldfoil', 'lmdcs', 'quads', 'sps', 'plaque', 'lmasc', 'rcs', 'silverfokapton', 'aes_rad'].map((name) => `models/eagle/nassp/${name}.jpg`),
  'models/eagle/nassp/palette.png',
  'models/eagle/lm-palette.png',
  'models/eva/flag.png',
  'data/apollo11/terrain/tranquility-albedo.jpg',
]

function copyPictures(): void {
  for (const file of TEXTURES) copy(file, `textures/${file.split('/').pop()}`)
  copy('models/eva/palette.png', 'textures/eva-palette.png')
}

// The ground's height, and the places kept clear of craters and stones.
function groundOf(tile: TerrainTile, spots: { east: number; north: number }[]): { heightAt: HeightAt; clear: [number, number][] } {
  const raw = new Uint16Array(bytes('data/apollo11/terrain/tranquility-heights.bin'))
  const things = Object.values(ITEM_PLACES)
  const clear = [...spots, ...things].map(({ east, north }): [number, number] => [east, north])
  return { heightAt: groundHeight(tile, raw, smallCraters(clear)), clear }
}

// Eagle's computer display: a face for each thing it showed, and since when (GET, s) it did.
async function writeDsky(): Promise<void> {
  const faces = model('eagle/dsky')
  const scene = new GlbScene('dsky-')
  faces.description.assemblies.forEach(({ id }, a) => {
    scene.add(id, partsOf(faces, (one) => one === a))
    copy(`models/eagle/dsky/${id}.png`, `textures/dsky-${id}.png`)
  })
  await scene.write(`${ASSETS}dsky.glb`)
  const shown: [number, string | null][] = []
  for (let get = LANDING[0].from; get <= TOUCHDOWN.to; get++) {
    const state = dskyAt(get)
    if (state !== shown.at(-1)?.[1]) shown.push([get, state])
  }
  saveJson('dsky.json', shown)
}

export async function exportTranquility(scene: Apollo11Scene): Promise<void> {
  scene.setMoment(MOMENT.from, 'eagle')
  copyPictures()
  const { fromEcliptic, ...sky } = skyAt(scene)
  const tile = json<TerrainTile>('data/apollo11/terrain/tranquility.json')
  const { heightAt, clear } = groundOf(tile, CREW.map(spotOf))

  await Promise.all([writeEagle(), writeItems(heightAt), writeCrew(heightAt), writeHands(), writeGround(tile, heightAt, sky.toSun, clear)])
  await regolithSlopes(`${PUBLIC}data/apollo11/terrain/regolith-detail.png`, `${ASSETS}textures/regolith-slopes.png`)
  await footprintSlopes(footprints().filter(({ get }) => get <= MOMENT.from), `${ASSETS}textures/footprints.png`)
  writeWalkHeights(heightAt)
  writeRadio()
  writeLanding(scene)
  const site = {
    ...sky,
    // How the sky over the other worlds (x to the equinox, y ecliptic north) stands here: its axes.
    skyAxes: [fromEcliptic([1, 0, 0]), fromEcliptic([0, 0, 1]), fromEcliptic([0, -1, 0])],
    walk: WALK,
    prints: PRINTS,
    // What goes on when no tour says: the flag and the salute, over and over; or, asked for, these.
    takes: { always: MOONWALK.flag.slice(0, 2), landing: [TOUCHDOWN], liftoff: [RISING] },
    eagleYaw: yaw(270),
  }
  saveJson('site.json', site)
  await writeDsky()
}
