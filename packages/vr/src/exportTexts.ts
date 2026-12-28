import { copyFileSync } from 'node:fs'
import { CREDIT_GROUPS } from '../../app/src/about/credits'
import { messagesFor } from '../../app/src/i18n/i18n'
import type { Messages } from '../../app/src/i18n/messages/en'
import { moonTexts } from './moonTexts'
import { smallTexts } from './smallTexts'
import { ASSETS, copy, copySpoken, ROOT, saveJson } from './assets'

// What is written and said at each place: the web app's lesson and tour texts and Lyra's clips, in
// both languages. `texts.json`: language -> key -> { title, text, clip }.

type Locale = 'de' | 'en'
interface Said {
  title: string
  text: string
  facts?: string[][]
  // Where the clip is under narration/<voice>/<language>/.
  clip: string
}

const PLANET_IDS = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'] as const

function lessonTexts(m: Messages): Record<string, Said> {
  const said: Record<string, Said> = {}
  const take = (key: string, lesson: { chapters: Record<string, { title: string; text: string }> }, folder: string, chapters: string[]) => {
    for (const id of chapters) said[`${key}-${id}`] = { title: lesson.chapters[id].title, text: lesson.chapters[id].text, clip: `lessons/${folder}/${id}` }
  }
  const { eagle, columbia, launcher, saturnV, voyager } = m.lessons
  take('eagle', eagle, 'eagle', ['whole', 'inside', 'panels', 'liftoff'])
  take('columbia', columbia, 'columbia', ['whole', 'inside', 'panels', 'today', 'notes'])
  take('launcher', launcher, 'launcher', ['whole', 'platform', 'crewArm', 'whiteRoom', 'liftoff'])
  take('saturnV', saturnV, 'saturnV', ['whole', 'sic'])
  take('voyager', voyager, 'voyager', ['on-board', 'golden-record', 'jupiter', 'saturn', 'pale-blue-dot', 'interstellar'])
  const { title, text } = m.lessons.planetSizes.lineup
  said.sizes = { title, text, clip: 'lessons/planetSizes/lineup' }
  return said
}

function tourTexts(m: Messages): Record<string, Said> {
  const stations = m.missions.apollo11.stations as Record<string, { title: string; text: string }>
  return Object.fromEntries(['launch', 'landing', 'firstStep', 'moonwalk', 'flag', 'experiments'].map((id) => [`tour-${id}`, { title: stations[id].title, text: stations[id].text, clip: `tours/apollo11/${id}` }]))
}

function planetTexts(m: Messages): Record<string, Said> {
  const planets = PLANET_IDS.map((id) => [`planet-${id}`, { title: m.scene.bodies[id], text: (m.planets.intros as Record<string, string>)[id], clip: `tours/grand/${id}-orbit` }] as const)
  return Object.fromEntries(planets)
}

const textsIn = (locale: Locale) => {
  const m = messagesFor(locale)
  return { ...lessonTexts(m), ...tourTexts(m), ...planetTexts(m), ...moonTexts(m, locale), ...smallTexts(m, locale) }
}

// Files the texts don't name: arriving at each body, and the Sun.
const MORE_CLIPS = [...['sun', ...PLANET_IDS].map((id) => `tours/grand/${id}-approach`), 'tours/grand/sun-orbit']

function writeClips(clips: Iterable<string>): void {
  for (const clip of new Set(clips)) for (const locale of ['de', 'en']) copySpoken(clip, locale)
}

const NASSP = 'licenses/nassp.txt'
const FONTS = [
  ['@fontsource-variable/inter-tight/files/inter-tight-latin-wght-normal.woff2', 'inter.woff2'],
  ['@fontsource-variable/inter-tight/files/inter-tight-latin-ext-wght-normal.woff2', 'inter-more.woff2'],
]

// The licenses page: the web app's list without its own building blocks, and what only this app has.
function writeCredits(): void {
  const webOnly = ['gl-matrix', 'AssemblyScript', 'Rolldown', 'IBM Plex Mono', 'KevinSonger']
  const credits = CREDIT_GROUPS.flatMap(({ credits: list }) => list)
    .filter(({ name }) => !webOnly.some((other) => name.startsWith(other)))
    .map(({ name, license, home, changes }) => ({ name: name.length > 130 ? `${name.slice(0, 127)}…` : name, license, home, changes: changes ?? '' }))
  saveJson('credits.json', [
    ...credits,
    { name: 'Godot Engine', license: 'MIT', home: 'https://godotengine.org/license', changes: '' },
    { name: 'Godot OpenXR Vendors plugin', license: 'MIT', home: 'https://github.com/GodotVR/godot_openxr_vendors', changes: '' },
    { name: 'Khronos OpenXR loader', license: 'Apache-2.0', home: 'https://github.com/KhronosGroup/OpenXR-SDK', changes: '' },
  ])
  for (const file of [NASSP, 'licenses/to-boldly-glow.txt', 'licenses/inter-tight.txt', 'licenses/astronomia.txt']) copy(file, file)
}

// What the models' parts and the drawings' marks are called.
// The sky's drawings: with '{}' where a number goes.
function skyLabels({ scene: { labels, phases } }: Messages) {
  const { tiltSideways, tiltTowardSun, tiltAwayFromSun } = labels
  const { lit } = phases as unknown as { lit: (percent: string) => string }
  return { ...labels, ...phases, tiltSideways: tiltSideways('{}'), tiltTowardSun: tiltTowardSun('{}'), tiltAwayFromSun: tiltAwayFromSun('{}'), lit: lit('{}') }
}

function labelsIn(locale: Locale) {
  const messages = messagesFor(locale)
  const { lessons, voyager } = messages
  const { saturnV, columbia, eagle, launcher, apollo11 } = lessons
  return {
    saturnV: saturnV.parts, columbia: columbia.parts, eagle: eagle.parts, launcher: launcher.parts, voyager: voyager.parts,
    probes: voyager.probes, heliopause: voyager.heliopause, terminationShock: voyager.terminationShock, apollo11: apollo11.labels, sky: skyLabels(messages),
  }
}

export function exportTexts(): void {
  const texts = { de: textsIn('de'), en: textsIn('en') }
  saveJson('texts.json', texts)
  const names = Object.fromEntries((['de', 'en'] as const).map((locale) => [locale, messagesFor(locale).scene.bodies]))
  saveJson('names.json', names)
  saveJson('labels.json', Object.fromEntries((['de', 'en'] as const).map((locale) => [locale, labelsIn(locale)])))
  writeClips([...Object.values(texts.de).flatMap(({ clip }) => clip || []), ...MORE_CLIPS])
  for (const [from, to] of FONTS) copyFileSync(`${ROOT}node_modules/${from}`, `${ASSETS}fonts/${to}`)
  writeCredits()
}
