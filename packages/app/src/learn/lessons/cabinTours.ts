import { msg } from '../../i18n/i18n'
import { COLUMBIA_STOPS, type ColumbiaStopId, EAGLE_STOPS, type EagleStopId, stopShot } from '../apollo/cabinStops'
import type { VehicleStage } from '../vehicle/vehicleStage'
import type { Chapter, Lesson } from '../lessonTypes'
import { COLUMBIA_INSIDE } from './columbia'
import { EAGLE_INSIDE } from './eagle'

// The tours on board Eagle and Columbia: stop by stop, each control and piece of equipment framed and
// told about - what it did, and what the crew lived on. One is welcomed in the middle of the cabin.

interface Words {
  title: string
  text: string
}

function chaptersOf<Stop extends string>(inside: VehicleStage, stops: Record<Stop, { frames: string[] }>, words: Record<Stop | 'welcome', Words>): Chapter[] {
  const chapter = (id: Stop | 'welcome', vehicle: VehicleStage): Chapter => ({ id, ...words[id], kind: 'vehicle', vehicle, seasonPhaseDegrees: 0 })
  const ids = Object.keys(stops) as Stop[]
  return [chapter('welcome', inside), ...ids.map((id) => chapter(id, { ...inside, shot: stopShot(id), frames: stops[id].frames }))]
}

const { eagleCabin, columbiaCabin } = msg.lessons

export const EAGLE_CABIN_LESSON: Lesson = {
  id: 'eagleCabin',
  title: eagleCabin.title,
  note: eagleCabin.note,
  chapters: chaptersOf<EagleStopId>({ vehicle: 'eagle', ...EAGLE_INSIDE }, EAGLE_STOPS, eagleCabin.chapters),
  markerLatitudeDegrees: 0,
}

export const COLUMBIA_CABIN_LESSON: Lesson = {
  id: 'columbiaCabin',
  title: columbiaCabin.title,
  note: columbiaCabin.note,
  chapters: chaptersOf<ColumbiaStopId>({ vehicle: 'columbia', ...COLUMBIA_INSIDE, shot: 'panels' }, COLUMBIA_STOPS, columbiaCabin.chapters),
  markerLatitudeDegrees: 0,
}
