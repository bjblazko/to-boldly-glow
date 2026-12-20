import type { StationText } from '../../i18n/messages/en/missions'
import type { ChapterFact, ChapterPhoto, FactIcon } from '../../learn/lessonTypes'

// Each Apollo 11 station's photo in the panel and its facts' symbols: NASA's own, public domain,
// fetched by packages/data-pipeline/src/fetchApollo11Photos.ts (each caption checked: no other
// credit). Where no photo of the moment exists, Marshall's sketches of July 1969.

interface Media {
  photo: string
  credit: 'NASA/JSC' | 'NASA/MSFC'
  // One per fact, in the texts' order (i18n/messages/en/apollo11Tour.ts).
  icons: FactIcon[]
}

export const STATION_MEDIA: Record<string, Media> = {
  launch: { photo: 'S69-39963', credit: 'NASA/JSC', icons: ['clock', 'mass', 'power'] },
  ascent: { photo: 'S69-39958', credit: 'NASA/JSC', icons: ['clock', 'clock', 'orbit'] },
  earthOrbit: { photo: '6902078', credit: 'NASA/MSFC', icons: ['orbit', 'clock', 'rotation'] },
  tli: { photo: 'as11-36-5355', credit: 'NASA/JSC', icons: ['clock', 'power', 'orbit'] },
  docking: { photo: '6902077', credit: 'NASA/MSFC', icons: ['clock', 'clock', 'signal'] },
  coast: { photo: 'as11-36-5390', credit: 'NASA/JSC', icons: ['power', 'orbit', 'clock'] },
  loi: { photo: 'as11-44-6552', credit: 'NASA/JSC', icons: ['clock', 'power', 'orbit'] },
  undocking: { photo: 'as11-44-6581', credit: 'NASA/JSC', icons: ['clock', 'power', 'orbit'] },
  landing: { photo: 'as11-37-5437', credit: 'NASA/JSC', icons: ['clock', 'clock', 'power'] },
  firstStep: { photo: 'as11-40-5878', credit: 'NASA/JSC', icons: ['clock', 'clock', 'rock'] },
  moonwalk: { photo: 'as11-40-5903', credit: 'NASA/JSC', icons: ['clock', 'signal', 'mass'] },
  flag: { photo: 'as11-40-5875', credit: 'NASA/JSC', icons: ['diameter', 'clock', 'signal'] },
  experiments: { photo: 'as11-40-5948', credit: 'NASA/JSC', icons: ['clock', 'rock', 'signal'] },
  columbiaAlone: { photo: 'as11-37-5445', credit: 'NASA/JSC', icons: ['clock', 'signal', 'orbit'] },
  liftoff: { photo: '6902073', credit: 'NASA/MSFC', icons: ['clock', 'power', 'orbit'] },
  rendezvous: { photo: 'as11-44-6642', credit: 'NASA/JSC', icons: ['power', 'clock', 'clock'] },
  tei: { photo: 'as11-44-6667', credit: 'NASA/JSC', icons: ['power', 'orbit', 'clock'] },
  entry: { photo: '6902072', credit: 'NASA/MSFC', icons: ['thermometer', 'clock', 'clock'] },
}

// A station's photo and facts for its card.
export function stationMedia(id: string, text: StationText): { photo?: ChapterPhoto; facts?: ChapterFact[] } {
  const media = STATION_MEDIA[id]
  if (!media) return {}
  const photo = text.caption ? { src: `images/apollo/${media.photo}.jpg`, caption: text.caption, credit: media.credit } : undefined
  return { photo, facts: text.facts?.map((fact, i) => ({ icon: media.icons[i] ?? 'clock', ...fact })) }
}
