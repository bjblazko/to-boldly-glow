import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { apollo11Tour as de } from '../src/i18n/messages/de/apollo11Tour'
import { apollo11Tour as en } from '../src/i18n/messages/en/apollo11Tour'
import { STATION_MEDIA, stationMedia } from '../src/missions/apollo11/apollo11StationMedia'
import { APOLLO11_STATIONS } from '../src/missions/apollo11/apollo11Stations'
import { CREDIT_GROUPS } from '../src/about/credits'

describe("the Apollo 11 tour's cards", () => {
  it('give every station a photo that is there, a caption, credited, and a symbol for each fact', () => {
    const credited = JSON.stringify(CREDIT_GROUPS)
    for (const { id } of APOLLO11_STATIONS) {
      for (const texts of [en, de]) {
        const text = texts.stations[id as keyof typeof texts.stations]
        const { photo, facts } = stationMedia(id, text)
        expect(photo?.caption, id).toBeTruthy()
        expect(existsSync(new URL(`../public/${photo!.src}`, import.meta.url)), photo!.src).toBe(true)
        expect(facts?.length, id).toBe(STATION_MEDIA[id].icons.length)
      }
      expect(credited, STATION_MEDIA[id].photo).toContain(STATION_MEDIA[id].photo)
    }
  })
})
