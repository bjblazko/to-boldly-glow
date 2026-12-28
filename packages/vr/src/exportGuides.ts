import { existsSync } from 'node:fs'
import type { StationText } from '../../app/src/i18n/messages/en/missions'
import type { Chapter, Lesson } from '../../app/src/learn/lessonTypes'
import { copy, copySpoken, picture, PUBLIC, saveJson } from './assets'
import { writeChart } from './exportCharts'
import { APOLLO_STATIONS, voyagerStation, whereIs, type Where } from './guideStages'
import { FILM } from './takes'

// The web app's lessons and guided tours, station by station, for the headset's guide: guides-de.json
// and guides-en.json. The app settles its language once, as it is loaded: this file runs in a process
// of its own for each (`tsx src/exportGuides.ts de`), started by exportScene.ts.

const locale = process.argv[2]
Object.assign(globalThis, { window: { location: { search: `?lang=${locale}` } } })
const { msg } = await import('../../app/src/i18n/i18n')
const { LESSON_TOPICS } = await import('../../app/src/learn/lessons/lessonCatalog')
const { VOYAGER_MISSIONS } = await import('../../app/src/missions/voyagerMissions')
const { stationMedia } = await import('../../app/src/missions/apollo11/apollo11StationMedia')
const { APOLLO11_ORIGINAL } = await import('../../app/src/missions/apollo11/apollo11Stations')
const { GRAND_TOUR } = await import('../../app/src/camera/tour/grandTour')
const { ORDER_LINES } = await import('../../app/src/narration/scripts/orders')
const { PLANETS } = await import('../../app/src/solarSystem/bodies')
const { narrationFor } = await import('./narration')

interface Station extends Where {
  id: string
  title: string
  text: string
  clips: string[]
  photo?: { file: string; caption: string }
  facts?: string[][]
  // A recording from the time, after the narrator.
  original?: string
  // How long one stays where nothing is told or goes on (s).
  stay?: number
}

const clips = new Set<string>()
const originals = new Set<string>()
const photos = new Set<string>()
const charts = new Map<string, { file: string; caption: string }>()
const flat = (path: string) => path.replaceAll('/', '-')

function clip(path: string): string[] {
  // The single planets of the lineup are not read out.
  if (/planetSizes\/(?!lineup|order)/.test(path)) return []
  if (!existsSync(`${PUBLIC}narration/lyra/${locale}/${path}.mp3`)) {
    console.warn(`no clip ${locale} ${path}`)
    return []
  }
  clips.add(path)
  return [path]
}

function photoOf(from?: { src: string; caption: string; credit: string }) {
  if (!from) return undefined
  photos.add(from.src)
  return { file: flat(from.src.replace('images/', '')), caption: `${from.caption}\n© ${from.credit}`.replace('© ', '') }
}

function original(file?: string): string | undefined {
  if (file) originals.add(file)
  return file && flat(file)
}

// The scene there brings its radio itself (takes.ts).
const heardIn = (where: Where) => where.stage?.takes !== undefined

function lessonStation(lesson: Lesson, chapter: Chapter): Station {
  const where = whereIs(lesson.id, chapter)
  return {
    ...where,
    id: chapter.id,
    title: chapter.title,
    text: chapter.text,
    clips: clip(`lessons/${lesson.id}/${chapter.id}`),
    photo: photoOf(chapter.photo) ?? charts.get(chapter.id),
    facts: chapter.facts?.map(({ label, value }) => [label, value]),
    original: heardIn(where) ? undefined : original(chapter.original?.clip),
  }
}

// The planets lined up in another order (by mass, by the length of their day ...), each told about.
function orderStations(lesson: Lesson): Station[] {
  return (lesson.sortings ?? []).slice(1).map(({ id, name, chapters, planetNotes = {} }) => {
    const order = chapters.flatMap(({ focusPlanetId }) => focusPlanetId ?? [])
    const names = order.map((one) => PLANETS.find((planet) => planet.id === one)!.name)
    return {
      world: 'sizes',
      place: 0,
      stage: { planet: '', order, notes: planetNotes },
      id: `order-${id}`,
      title: name,
      text: ORDER_LINES[locale as keyof typeof ORDER_LINES][id](names),
      clips: clip(`lessons/${lesson.id}/order-${id}`),
      facts: order.map((one, i) => [names[i], planetNotes[one]]),
    }
  })
}

function lessonGuide(group: string, lesson: Lesson) {
  const stations = [...lesson.chapters.map((chapter) => lessonStation(lesson, chapter)), ...orderStations(lesson)]
  return { id: lesson.id, kind: 'lesson', group, title: lesson.title, note: lesson.note ?? '', stations }
}

const facts = (list?: { label: string; value: string }[]) => list?.map(({ label, value }) => [label, value])

function voyagerGuide(id: 'voyager1' | 'voyager2') {
  const words = msg.missions[id]
  const stations = VOYAGER_MISSIONS[id].stations.map((station): Station => {
    const { title, text, facts: known } = words.stations[station.id]
    return { ...voyagerStation(id, station.id), id: station.id, title, text, clips: clip(`tours/${id}/${station.id}`), photo: photoOf(station.photo), facts: facts(known) }
  })
  return { id, kind: 'tour', title: words.title, note: words.meta, stations }
}

function apolloGuide() {
  const words = msg.missions.apollo11.stations as Record<string, StationText>
  const stations = Object.entries(APOLLO_STATIONS).map(([id, where]): Station => {
    const media = stationMedia(id, words[id])
    const heard = APOLLO11_ORIGINAL[id]
    return { ...where, id, title: words[id].title, text: words[id].text, clips: clip(`tours/apollo11/${id}`), photo: photoOf(media.photo), facts: facts(media.facts), original: heardIn(where) ? undefined : original(heard && `apollo11/${heard}`) }
  })
  return { id: 'apollo11Tour', kind: 'tour', title: msg.missions.apollo11.title, note: '', stations }
}

// The tour's cinema cut: no narrator, nothing to read but each scene's title.
const FILM_STAY = 20
function filmGuide() {
  const { film } = msg.missions.apollo11
  const words = msg.missions.apollo11.stations as Record<string, StationText>
  const stations = Object.entries(APOLLO_STATIONS).map(([id, where]): Station => {
    const takes = FILM[id]
    return { ...where, stage: takes ? { ...where.stage, takes } : where.stage, id, title: words[id].title, text: '', clips: [], stay: takes ? undefined : FILM_STAY }
  })
  return { id: 'apollo11Film', kind: 'film', title: `Apollo 11 · ${film.film}`, note: film.filmHint, stations }
}

const PLANET_PLACES = ['sun', 'mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune']

function grandGuide() {
  const told = narrationFor(locale)
  const stations = GRAND_TOUR.map(({ bodyId, stop }): Station => {
    const words = told[stop]
    return { world: 'planets', place: PLANET_PLACES.indexOf(bodyId), id: stop, title: msg.scene.bodies[bodyId], text: words.orbit, clips: [...clip(`tours/grand/${stop}-approach`), ...clip(`tours/grand/${stop}-orbit`)] }
  })
  return { id: 'grand', kind: 'tour', title: msg.ui.tours.grand.title, note: msg.ui.tours.grand.meta, stations }
}

// The headset's menu has two shelves: the sky, and the missions.
const groupOf = (topic: string) => (topic === msg.lessons.topics.missions ? 'missions' : 'sky')
// A chapter's chart hangs where others have a photo.
for (const chapter of LESSON_TOPICS.flatMap(({ lessons }) => lessons.flatMap(({ chapters }) => chapters))) {
  if (chapter.chart) charts.set(chapter.id, await writeChart(chapter.chart, locale, msg.voyager.charts))
}
const lessons = LESSON_TOPICS.flatMap((topic) => topic.lessons.map((lesson) => lessonGuide(groupOf(topic.title), lesson)))
saveJson(`guides-${locale}.json`, [grandGuide(), voyagerGuide('voyager1'), voyagerGuide('voyager2'), apolloGuide(), filmGuide(), ...lessons])
for (const path of clips) copySpoken(path, locale)
for (const path of originals) copy(`audio/${path}.mp3`, `audio/${flat(path)}.mp3`)
// The photos are the same in every language.
if (locale === 'en') for (const src of photos) await picture(src, `photo-${flat(src.replace('images/', ''))}`, 1280)
console.log(`guides ${locale}: ${clips.size} clips, ${originals.size} recordings, ${photos.size} photos`)
