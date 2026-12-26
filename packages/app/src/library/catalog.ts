import { msg } from '../i18n/i18n'
import { LESSONS_BY_ID } from '../learn/lessons/lessonCatalog'
import type { Lesson } from '../learn/lessonTypes'
import type { TourId } from '../tours/tourLibrary'

// Everything the start page offers, a tour or a lesson, by one key: 'lesson:<id>' or 'tour:<id>'.
// The links between them ("further") and the start page's layouts name them by it.
export type EntryKey = `lesson:${string}` | `tour:${TourId}`

export type Entry = { key: EntryKey; title: string; meta: string; kind: 'lesson' | 'tour' | 'film'; href: string } & ({ lesson: Lesson } | { tour: TourId })

export function entryOf(key: EntryKey): Entry | null {
  const [kind, id] = key.split(':') as ['lesson' | 'tour', string]
  if (kind === 'lesson') {
    const lesson = LESSONS_BY_ID[id]
    return lesson ? { key, title: lesson.title, meta: msg.ui.lesson.chapterCount(lesson.chapters.length), kind: 'lesson', href: `#lesson/${id}`, lesson } : null
  }
  const text = tourText(id as TourId)
  return text ? { key, ...text, kind: id === 'apollo11Film' ? 'film' : 'tour', href: `#tour/${id}`, tour: id as TourId } : null
}

function tourText(tour: TourId): { title: string; meta: string } | null {
  const { apollo11 } = msg.missions
  const texts: Record<TourId, { title: string; meta: string }> = {
    grand: msg.ui.tours.grand,
    voyager1: msg.missions.voyager1,
    voyager2: msg.missions.voyager2,
    apollo11: { title: apollo11.title, meta: apollo11.film.tourHint },
    apollo11Film: { title: apollo11.title, meta: apollo11.film.filmHint },
  }
  return texts[tour] ?? null
}

// Every entry of a list of keys that exists.
export function entriesOf(keys: readonly EntryKey[]): Entry[] {
  return keys.map(entryOf).filter((entry): entry is Entry => entry !== null)
}
