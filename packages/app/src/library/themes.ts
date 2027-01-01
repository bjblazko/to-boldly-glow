import { msg } from '../i18n/i18n'
import { entryOf, type Entry, type EntryKey } from './catalog'

// What there is to experience, by subject: each with the ways into it (a guided tour, a film, a
// lesson) and, under them, the craft one can look at by themselves. The headset app's menu is made
// of the same list (packages/vr/src/exportGuides.ts).
export interface Theme {
  id: keyof typeof msg.library.themes
  // The model that stands for it (see pictures below).
  model: Model
  ways: EntryKey[]
  models: EntryKey[]
}

// The 3D models the menu shows: pictures of them in public/images/menu, live in the headset.
export type Model = 'saturn' | 'saturnV' | 'launcher' | 'columbia' | 'eagle' | 'voyager' | 'earth'

export const THEMES: readonly Theme[] = [
  { id: 'planets', model: 'saturn', ways: ['tour:grand', 'lesson:planetSizes'], models: [] },
  {
    id: 'apollo',
    model: 'saturnV',
    ways: ['tour:apollo11', 'tour:apollo11Film', 'lesson:apollo11'],
    models: ['lesson:saturnV', 'lesson:launcher', 'lesson:columbia', 'lesson:eagle', 'lesson:columbiaCabin', 'lesson:eagleCabin'],
  },
  { id: 'voyager', model: 'voyager', ways: ['tour:voyager1', 'tour:voyager2', 'lesson:voyager'], models: ['lesson:voyagerDeepDive'] },
  { id: 'earthAndMoon', model: 'earth', ways: ['lesson:seasons', 'lesson:moonPhases', 'lesson:solarEclipse'], models: [] },
]

// The craft's own lessons, by the model on their button.
export const MODEL_OF: Partial<Record<EntryKey, Model>> = {
  'lesson:saturnV': 'saturnV',
  'lesson:launcher': 'launcher',
  'lesson:columbia': 'columbia',
  'lesson:eagle': 'eagle',
  'lesson:columbiaCabin': 'columbia',
  'lesson:eagleCabin': 'eagle',
  'lesson:voyagerDeepDive': 'voyager',
}

export interface Way {
  entry: Entry
  // 'Guided tour', 'Film' or 'Lesson'.
  label: string
  // What it is like, in a sentence (a craft's button: its name).
  text: string
  // How long it takes.
  time: string
}

export function wayOf(key: EntryKey): Way {
  const entry = entryOf(key)
  if (!entry) throw new Error(`the menu offers ${key}, which does not exist`)
  const { ways, times, kinds, ownPace } = msg.library
  const text = (ways as Partial<Record<EntryKey, string>>)[key] ?? entry.title
  const time = 'tour' in entry ? times[entry.tour] : `${msg.ui.lesson.chapterCount(entry.lesson.chapters.length)}, ${ownPace}`
  return { entry, label: kinds[entry.kind], text, time }
}
