import type { Chapter } from '../../app/src/learn/lessonTypes'
import type { VehicleStage } from '../../app/src/learn/vehicle/vehicleStage'
import { cabinStop, type Labels } from './cabinStop'
import { FLIGHT, LANDING, LAUNCH, LIFTOFF, TOUR, type Take } from './takes'

// Which of the headset's worlds shows a lesson's chapter or a tour's station, at which of its places
// (their order: the worlds' `places`, godot/scripts/worlds), and what it is told about it.

export interface Where {
  world: string
  place: number
  stage?: Record<string, unknown>
}

// The cabins are places to sit in, not parts of a model.
const CABINS: Record<string, Record<string, Where>> = {
  columbia: { inside: { world: 'orbit', place: 1 }, panels: { world: 'orbit', place: 2 }, seats: { world: 'orbit', place: 1 }, today: { world: 'orbit', place: 3 }, notes: { world: 'orbit', place: 3 } },
  eagle: { inside: { world: 'tranquility', place: 4 }, panels: { world: 'tranquility', place: 5 } },
  columbiaCabin: { welcome: { world: 'orbit', place: 1 } },
  eagleCabin: { welcome: { world: 'tranquility', place: 4 } },
  launcher: {
    whole: { world: 'pad', place: 3 },
    tower: { world: 'pad', place: 4 },
    arms: { world: 'pad', place: 5 },
    crewArm: { world: 'pad', place: 2 },
    whiteRoom: { world: 'pad', place: 6 },
    escape: { world: 'pad', place: 7 },
    platform: { world: 'pad', place: 0 },
    holddown: { world: 'pad', place: 1 },
    liftoff: { world: 'pad', place: 1, stage: { takes: LAUNCH } },
  },
}

// The places round what flies: beside it, and farther off from the whole stack.
const BESIDE = 4
const WIDE = 5
const WHOLE_STACK = 6
const FLIES = (takes: Take[], under: string, place = BESIDE): Where => ({ world: 'orbit', place, stage: { takes, under } })
const LANDS: Where = { world: 'tranquility', place: 0, stage: { takes: LANDING } }
const LIFTS_OFF: Where = { world: 'tranquility', place: 3, stage: { takes: LIFTOFF } }

const CLOSEUPS: Record<string, Where> = {
  transposition: FLIES(TOUR.docking, 'none', WIDE),
  undocking: FLIES(FLIGHT.undocking, 'moon'),
  landing: LANDS,
  liftoff: LIFTS_OFF,
  rendezvous: FLIES(FLIGHT.rendezvous, 'moon'),
  entry: FLIES(FLIGHT.entry, 'earth'),
}

function voyagerChapter(chapter: Chapter): Where {
  const stage = chapter.voyager!
  if (chapter.kind === 'voyagerRecord') return { world: 'voyager', place: 1, stage: { side: stage.side ?? 'cover', spinning: stage.spinning ?? false } }
  if (chapter.kind === 'voyagerProbe') return stage.explode ? { world: 'hangar', place: 0, stage: { vehicle: 'voyager', ...stage } } : { world: 'voyager', place: 0 }
  if (stage.route?.view === 'paleBlueDot') return { world: 'voyager', place: 4 }
  return { world: 'route', place: 0, stage: { ...stage.route } }
}

function skyChapter(chapter: Chapter): Where {
  if (chapter.kind === 'sizes') return { world: 'sizes', place: 0, stage: { planet: chapter.focusPlanetId ?? '' } }
  return { world: 'lab', place: 0, stage: { kind: chapter.kind, season: chapter.seasonPhaseDegrees, ...chapter.phases, ...chapter.eclipse } }
}

// Both worlds' places made for the stop one is at (cabin_stop.gd).
const AT_STOP = 9

function vehicleChapter(lesson: string, id: string, stage: VehicleStage, labels: Labels): Where {
  if (stage.frames) return { world: stage.vehicle === 'eagle' ? 'tranquility' : 'orbit', place: AT_STOP, stage: { stop: cabinStop(stage.vehicle, id, labels) } }
  return CABINS[lesson]?.[id] ?? { world: 'hangar', place: 0, stage: { ...stage } }
}

function routeChapter(stage: NonNullable<Chapter['apolloRoute']>): Where {
  return stage.closeup ? CLOSEUPS[stage.closeup] : { world: 'flightpath', place: 0, stage: { ...stage } }
}

export function whereIs(lesson: string, chapter: Chapter, labels: Labels = {}): Where {
  if (chapter.voyager) return voyagerChapter(chapter)
  if (chapter.vehicle) return vehicleChapter(lesson, chapter.id, chapter.vehicle, labels)
  if (chapter.apolloRoute) return routeChapter(chapter.apolloRoute)
  return skyChapter(chapter)
}

const PROBE = (stage: Record<string, unknown>): Where => ({ world: 'voyager', place: 6, stage })

// Astronomical units: how small the Sun has become.
const VOYAGER_STATIONS: Record<string, Where> = {
  launch: PROBE({ behind: 'earth', au: 1 }),
  overtake: PROBE({ twin: true, au: 2 }),
  jupiter: PROBE({ behind: 'jupiter', au: 5.2 }),
  saturn: PROBE({ behind: 'saturn', au: 9.5 }),
  uranus: PROBE({ behind: 'uranus', au: 19 }),
  neptune: PROBE({ behind: 'neptune', au: 30 }),
  'pale-blue-dot': { world: 'voyager', place: 4, stage: { au: 40 } },
}

// Past the planets there is nothing left to see but how far she has come: her way on the map, out
// through the bubble the solar wind blows.
const FARTHER: Record<string, [string, string]> = {
  'termination-shock': ['1977-09-05', '2005-01-01'],
  heliopause: ['1990-01-01', '2019-01-01'],
  today: ['1977-09-05', '2026-11-15'],
}

export function voyagerStation(probe: string, id: string): Where {
  const dates = FARTHER[id]
  if (!dates) return VOYAGER_STATIONS[id]
  return { world: 'route', place: 0, stage: { from: dates[0], to: dates[1], view: 'heliosphere', probes: [probe] } }
}

export const APOLLO_STATIONS: Record<string, Where> = {
  launch: { world: 'pad', place: 3, stage: { takes: TOUR.launch } },
  ascent: FLIES(TOUR.ascent, 'earth', WHOLE_STACK),
  earthOrbit: FLIES(TOUR.earthOrbit, 'earth', WIDE),
  tli: FLIES(TOUR.tli, 'earth', WIDE),
  docking: FLIES(TOUR.docking, 'none', WIDE),
  coast: { world: 'flightpath', place: 0, stage: { view: 'whole', from: 2.08, to: 2.97, freeReturn: true } },
  loi: FLIES(TOUR.loi, 'moon'),
  undocking: FLIES(TOUR.undocking, 'moon'),
  landing: { ...LANDS, stage: { takes: TOUR.landing } },
  firstStep: { world: 'tranquility', place: 2, stage: { takes: TOUR.firstStep } },
  moonwalk: { world: 'tranquility', place: 7, stage: { takes: TOUR.moonwalk } },
  flag: { world: 'tranquility', place: 1, stage: { takes: TOUR.flag } },
  experiments: { world: 'tranquility', place: 6, stage: { takes: TOUR.experiments } },
  // On Collins's couch.
  columbiaAlone: { world: 'orbit', place: 1, stage: { eagle: 'none' } },
  liftoff: LIFTS_OFF,
  rendezvous: FLIES(TOUR.rendezvous, 'moon'),
  tei: { world: 'flightpath', place: 0, stage: { view: 'whole', from: 3.9, to: 4.88, burn: 'tei' } },
  entry: FLIES(TOUR.entry, 'earth'),
}
