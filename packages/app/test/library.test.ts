import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { LESSONS_BY_ID } from '../src/learn/lessons/lessonCatalog'
import { entryOf, type EntryKey } from '../src/library/catalog'
import { hasPictogram } from '../src/library/pictograms'
import { RELATED } from '../src/library/related'
import { MODEL_OF, THEMES, wayOf } from '../src/library/themes'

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

  it('offers every lesson, tour and film in the menu, once', () => {
    const keys = THEMES.flatMap(({ ways, models }) => [...ways, ...models])
    expect(new Set(keys).size).toBe(keys.length)
    expect([...keys].sort()).toEqual([...LESSONS, 'tour:grand', ...MISSION_TOURS].sort())
  })

  it('says of each what it is, what it is like and how long it takes, and shows its model', () => {
    for (const { model, ways, models } of THEMES) {
      expect(existsSync(`public/images/menu/${model}.webp`), model).toBe(true)
      for (const key of [...ways, ...models]) {
        const { label, text, time } = wayOf(key)
        expect([label, text, time].every(Boolean), key).toBe(true)
      }
      for (const key of models) expect(existsSync(`public/images/menu/${MODEL_OF[key]}.webp`), key).toBe(true)
    }
  })

  it("tells Apollo 11's three ways apart", () => {
    const ways = THEMES.find(({ id }) => id === 'apollo')!.ways.map(wayOf)
    expect(new Set(ways.map(({ label }) => label)).size).toBe(3)
  })

  it('draws every lesson and tour', () => {
    for (const key of [...LESSONS, 'tour:grand', ...MISSION_TOURS] as EntryKey[]) expect(hasPictogram(key), key).toBe(true)
  })
})
