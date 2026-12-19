import { msg } from '../i18n/i18n'
import type { EntryKey } from './catalog'

// The start page's other layouts, as shelves of entries. A shelf's tour 'tour:apollo11' stands for
// both of its ways (the tour and the film, on one card).
export interface Shelf {
  title: string
  keys: EntryKey[]
}

// By subject: each mission whole - its tours, then its lessons in the order they build up.
export function subjectShelves(): Shelf[] {
  const { subjects } = msg.library
  return [
    { title: subjects.apollo, keys: ['tour:apollo11', 'lesson:saturnV', 'lesson:launcher', 'lesson:columbia', 'lesson:eagle', 'lesson:apollo11'] },
    { title: subjects.voyager, keys: ['tour:voyager1', 'tour:voyager2', 'lesson:voyager', 'lesson:voyagerDeepDive'] },
    { title: subjects.earthAndMoon, keys: ['lesson:seasons', 'lesson:moonPhases', 'lesson:solarEclipse'] },
    { title: subjects.planets, keys: ['lesson:planetSizes', 'tour:grand'] },
  ]
}

// The journey: outwards from Earth, every lesson and tour a step on the way.
export function journeyStages(): Shelf[] {
  const { stages } = msg.library
  return [
    { title: stages.earth, keys: ['lesson:seasons'] },
    { title: stages.moon, keys: ['lesson:moonPhases', 'lesson:solarEclipse'] },
    { title: stages.apollo, keys: ['lesson:saturnV', 'lesson:launcher', 'lesson:columbia', 'lesson:eagle', 'lesson:apollo11', 'tour:apollo11'] },
    { title: stages.planets, keys: ['lesson:planetSizes', 'tour:grand'] },
    { title: stages.beyond, keys: ['lesson:voyager', 'tour:voyager1', 'tour:voyager2', 'lesson:voyagerDeepDive'] },
  ]
}
