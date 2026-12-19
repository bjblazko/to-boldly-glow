import { msg } from '../../i18n/i18n'
import { tourRoom } from '../../learn/lessonFrame'
import type { StationCard, TourOutline } from '../missionTourUi'
import { timecode } from '../scrubControls'
import type { Scrubbable } from '../tourShuttle'
import type { TourCamera } from './apollo11Camera'
import type { Apollo11Clock } from './apollo11Clock'
import { TOUR_CUT, type Apollo11Cut } from './apollo11Cut'
import type { Apollo11Scene } from './apollo11Scene'
import { stationMedia } from './apollo11StationMedia'
import { missionClock, missionMark, missionWhen } from './missionTime'
import { exposeStoryboard } from './storyboardHook'

// The Apollo 11 tour's panel and bar: its outline, each station's card, the jog and shuttle, and
// its room on the screen beside them.

// What of the playing tour the jog and shuttle need.
interface Played {
  cut: Apollo11Cut
  clock: Apollo11Clock
  scene: Apollo11Scene
  rate: number
  camera?: TourCamera | null
}

// The tour as the jog and shuttle drive it: shuttling holds the tour's own play, letting go leaves
// it standing where it got to. (On the dev server the storyboard drives it too.)
export function scrubbable(running: Played, silence: () => void): Scrubbable {
  exposeStoryboard(running.clock, running.cut.starts, () => running.camera ?? null, running.scene)
  const texts = msg.missions.apollo11.stations
  let start = 0
  const stations = running.cut.stations.map((station) => {
    const entry = { start, seconds: station.seconds, title: texts[station.id as keyof typeof texts].title }
    start += station.seconds
    return entry
  })
  return {
    get length() {
      return running.clock.length
    },
    get position() {
      return running.clock.position
    },
    get rate() {
      return running.rate
    },
    stations,
    seek: (position) => running.clock.seek(position),
    setRate: (rate) => {
      running.rate = rate
      running.clock.setPaused(true)
      silence()
    },
    headline: () => missionClock(running.clock.moment.get, msg.missions.apollo11.time.day),
    readout: () => `${msg.missions.apollo11.time.afterLaunch} · ${msg.missions.apollo11.time.tour} ${timecode(running.clock.position)}`,
  }
}

export function outline(cut: Apollo11Cut): TourOutline {
  const texts = msg.missions.apollo11.stations
  return { id: 'apollo11', stations: cut.stations.map((station) => ({ title: texts[station.id as keyof typeof texts].title, mark: missionMark(station.from, msg.missions.apollo11.time) })) }
}

export function card(index: number): StationCard {
  const station = TOUR_CUT.stations[index]
  const text = msg.missions.apollo11.stations[station.id as keyof typeof msg.missions.apollo11.stations]
  return { title: text.title, text: text.text, when: `${missionWhen(station.from, msg.missions.apollo11.time.day)} ${msg.missions.apollo11.time.afterLaunch}`, ...stationMedia(station.id, text) }
}

// The tour's room on the screen: beside its panel and above its bar, or all of it with the
// interface hidden (More, or H).
export function screenRoom(): ReturnType<typeof tourRoom> {
  return tourRoom(globalThis.innerWidth, globalThis.innerHeight, globalThis.document?.body?.hasAttribute('data-ui-hidden') ?? false)
}
