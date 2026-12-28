import { mat4 } from 'gl-matrix'
import type { Apollo11Scene } from '../../app/src/missions/apollo11/apollo11Scene'
import { craftAt } from '../../app/src/missions/apollo11/craftChoreography'
import { placed } from '../../app/src/missions/apollo11/craftPlacement'
import { figurePose } from '../../app/src/missions/apollo11/evaMotion'
import { itemState, PART_OF, type ItemPart } from '../../app/src/missions/apollo11/evaItemMotion'
import { itemPart } from '../../app/src/missions/apollo11/evaItemPose'
import { boneMatrices } from '../../app/src/missions/apollo11/evaSkeleton'
import type { Bone } from '../../app/src/missions/apollo11/evaBones'
import { CREW, crewAt, ITEM_PLACES, type CrewState } from '../../app/src/missions/apollo11/evaTimeline'
import { LINES } from '../../app/src/missions/apollo11/radioSubtitles'
import { moonAxes64, toMoonFrame } from '../../app/src/missions/apollo11/moonOrientation'
import { ASSETS, copy, model, saveJson } from './assets'
import { GlbScene, partsOf } from './glb'
import type { HeightAt } from './ground'
import { fromMoon, MOMENT, yaw } from './siteFrame'
import { AWAY, clipName, MOONWALK, RADIO_HEARD, TOUCHDOWN, type Take } from './takes'

// Armstrong and Aldrin and what they set up, as the web app moves them, in the takes the headset
// shows (takes.ts): an animation for each, named after the second it begins. And Eagle's way down.

const FRAMES_A_SECOND = 8
const EAGLE_YAW = yaw(270)
const TAKES: Take[] = Object.values(MOONWALK).flat()

const framesOf = (take: Take) => Array.from({ length: Math.round((take.to - take.from) * FRAMES_A_SECOND) + 1 }, (_, i) => i / FRAMES_A_SECOND)

function standing(heightAt: HeightAt, { east, north, facing }: { east: number; north: number; facing: number }): mat4 {
  const m = mat4.fromTranslation(mat4.create(), [east, heightAt(east, north), -north])
  return mat4.rotateY(m, m, yaw(facing))
}

// On the ground, on the footpad, or on the ladder facing it (the web's evaRenderer.ts).
function crewPlace(heightAt: HeightAt, state: CrewState): mat4 {
  if ('east' in state) return standing(heightAt, state)
  const eagle = mat4.fromYRotation(mat4.create(), EAGLE_YAW)
  if ('pad' in state) return mat4.translate(eagle, eagle, [0, 0.22, 4.45])
  mat4.translate(eagle, eagle, [0, state.ladder, 4.0 - 0.53 * (state.ladder - 1) + 0.18])
  return mat4.rotateY(eagle, eagle, Math.PI)
}

export async function writeCrew(heightAt: HeightAt): Promise<void> {
  const figure = model('eva/astronaut')
  const bones = figure.description.assemblies.map(({ id }) => id as Bone)
  for (const [who, crew] of CREW.entries()) {
    const scene = new GlbScene()
    const nodes = bones.map((bone, assembly) => scene.add(bone, partsOf(figure, (a) => a === assembly)))
    for (const take of TAKES) {
      const times = framesOf(take)
      const poses = times.map((time) => {
        const get = take.from + time
        const state = crewAt(crew, get)
        return state && { place: crewPlace(heightAt, state), bones: boneMatrices(figurePose(state, get, who)) }
      })
      scene.animate(clipName(take), nodes, times, (frame, node) => {
        const pose = poses[frame]
        return pose ? mat4.multiply(mat4.create(), pose.place, pose.bones[bones[node]]) : AWAY
      })
    }
    await scene.write(`${ASSETS}${crew}.glb`)
  }
}

export async function writeItems(heightAt: HeightAt): Promise<void> {
  const items = model('eva/items')
  const parts = items.description.assemblies.map(({ id }) => id as ItemPart)
  const places = {
    frame: (part: ItemPart) => standing(heightAt, ITEM_PLACES[PART_OF[part]]),
    crewPlace: (crew: (typeof CREW)[number], get: number) => {
      const state = crewAt(crew, get)
      return state && 'east' in state ? standing(heightAt, state) : null
    },
  }
  const at = (part: ItemPart, get: number) => itemPart(part, get, places) ?? AWAY
  const scene = new GlbScene()
  const nodes = parts.map((part, assembly) => scene.add(part, partsOf(items, (a) => a === assembly)).setMatrix(at(part, itemState(PART_OF[part], MOMENT.from) ? MOMENT.from : TAKES.at(-1)!.to) as never))
  for (const take of TAKES) {
    const times = framesOf(take)
    scene.animate(clipName(take), nodes, times, (frame, node) => at(parts[node], take.from + times[frame]))
  }
  await scene.write(`${ASSETS}items.glb`)
}

// Eagle over the site every half second until she stands: [GET, x, y, z, how far she leans back
// (radians, about the axis across her way)].
export function writeLanding(scene: Apollo11Scene): void {
  const rows: number[][] = []
  for (let get = TOUCHDOWN.from; get <= TOUCHDOWN.to; get += 0.5) {
    scene.setMoment(get, 'eagle')
    const site = scene.siteNowKm()
    const eagle = site && placed(scene, craftAt(get), site).find(({ slot }) => slot === 'eagle')
    if (!eagle) throw new Error(`no Eagle at ${get}`)
    const axes = moonAxes64(scene.julianDay())
    const inSite = (from: number) => fromMoon(toMoonFrame(axes, [eagle.world[from], eagle.world[from + 1], eagle.world[from + 2]]))
    const [at, up] = [inSite(12), inSite(4)]
    rows.push([get, at[0], Math.max(0, at[1]), at[2], Math.atan2(up[0], up[1])])
  }
  saveJson('landing.json', rows.map((row) => row.map((value) => Number(value.toFixed(4)))))
}

export function writeRadio(): void {
  for (const { file, name } of RADIO_HEARD) copy(`audio/apollo11/${file}.mp3`, `audio/${name}.mp3`)
  saveJson('radio.json', RADIO_HEARD.map(({ file, name, get, seconds }) => ({ name, at: get, seconds, lines: LINES[file === 'launch' ? 'countdown' : file] ?? [] })))
}
