import { describe, expect, it } from 'vitest'
import { LESSONS_BY_ID } from '../src/learn/lessons/lessonCatalog'
import { entryOf, type EntryKey } from '../src/library/catalog'
import { hasPictogram } from '../src/library/pictograms'
import { RELATED } from '../src/library/related'
import { journeyStages, subjectShelves } from '../src/library/startShelves'

const LESSONS = Object.keys(LESSONS_BY_ID).map((id) => `lesson:${id}` as EntryKey)
const MISSION_TOURS: EntryKey[] = ['tour:voyager1', 'tour:voyager2', 'tour:apollo11', 'tour:apollo11Film']

describe('the library', () => {
  it('offers something further at the end of every lesson and mission tour', () => {
    for (const key of [...LESSONS, ...MISSION_TOURS]) expect(RELATED[key]?.length, key).toBeGreaterThanOrEqual(3)
  })

  it('links only to what exists, never to itself or twice', () => {
    for (const [key, related = []] of Object.entries(RELATED)) {
      expect(entryOf(key as EntryKey), key).not.toBeNull()
      for (const other of related) expect(entryOf(other), `${key} → ${other}`).not.toBeNull()
      expect(related).not.toContain(key)
      expect(new Set(related).size).toBe(related.length)
    }
  })

  it('sends the Apollo 11 tour on to the lessons on its craft', () => {
    expect(RELATED['tour:apollo11']).toEqual(expect.arrayContaining(['lesson:saturnV', 'lesson:launcher', 'lesson:columbia', 'lesson:eagle']))
  })

  it('lays out every lesson and tour in each layout, once', () => {
    for (const shelves of [subjectShelves(), journeyStages()]) {
      const keys = shelves.flatMap((shelf) => shelf.keys)
      expect(new Set(keys).size).toBe(keys.length)
      expect([...keys].sort()).toEqual([...LESSONS, 'tour:grand', 'tour:voyager1', 'tour:voyager2', 'tour:apollo11'].sort())
    }
  })

  it('draws every lesson and tour', () => {
    for (const key of [...LESSONS, 'tour:grand', ...MISSION_TOURS] as EntryKey[]) expect(hasPictogram(key), key).toBe(true)
  })
})
