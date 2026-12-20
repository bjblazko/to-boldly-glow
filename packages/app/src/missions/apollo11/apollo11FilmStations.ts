import type { TourStation } from './apollo11Clock'

// The Apollo 11 film's cut (the tour's cinema version: no narrator, no text, the sound and the radio
// from the time only): the same stations and shots as the tour (stationShots.ts), cut for the
// drama - the launch, the climb, the landing and the first step at length and in real time, the
// waits between them short (the coast in seconds) - some 20 minutes against the tour's 50. Without
// a narrator to wait for, the stations start where the action does.

const T = (hours: number, minutes: number, seconds = 0) => hours * 3600 + minutes * 60 + seconds
const around = (moment: number, before: number, after: number) => ({ from: moment - before, to: moment + after })

export const APOLLO11_FILM_STATIONS: TourStation[] = [
  // The countdown's last 40 seconds, the release in slow motion, the climb past the moment of most
  // aerodynamic pressure.
  { id: 'launch', from: -40, to: 90, seconds: 139, realTime: [{ from: -40, to: 0.2 }, { from: 0.2, to: 3.2, rate: 0.25 }, { from: 3.2, to: 90 }] },
  { id: 'ascent', from: 90, to: T(0, 11, 49.33), seconds: 115, realTime: [{ from: 90, to: 108 }, { from: 155, to: 203 }, { from: 543, to: 560 }, { from: 690, to: T(0, 11, 49.33) }] },
  { id: 'earthOrbit', from: T(0, 11, 49.33), to: T(2, 44), seconds: 25, maxRate: 90 },
  { id: 'tli', from: T(2, 44), to: T(2, 58), seconds: 50, realTime: [around(T(2, 44, 16.2), 16.2, 20)] },
  {
    id: 'docking',
    from: T(3, 15, 15),
    to: T(4, 17, 18),
    seconds: 80,
    realTime: [around(T(3, 15, 23), 8, 12), { from: T(3, 15, 45), to: T(3, 23, 38.7), rate: 30 }, around(T(3, 24, 3.7), 10, 10), around(T(4, 17, 3), 5, 10)],
  },
  { id: 'coast', from: T(4, 40), to: T(75, 40), seconds: 25 },
  { id: 'loi', from: T(75, 49, 30), to: T(80, 20), seconds: 50, maxRate: 90, realTime: [around(T(75, 49, 50.37), 20.37, 20)] },
  { id: 'undocking', from: T(100, 11, 30), to: T(101, 36, 24), seconds: 60, maxRate: 90, realTime: [around(T(100, 12), 15, 15), around(T(101, 36, 14), 10, 10)] },
  // The first alarm heard out to "we're go on that alarm", the last minutes down in real time.
  { id: 'landing', from: T(102, 33), to: T(102, 46, 16), seconds: 200, maxRate: 90, realTime: [{ from: T(102, 38, 15), to: T(102, 38, 45) }, { from: T(102, 43, 50), to: T(102, 46, 16) }] },
  { id: 'firstStep', from: T(109, 23, 55), to: T(109, 25, 45), seconds: 95, realTime: [{ from: T(109, 24, 0), to: T(109, 25, 30) }] },
  { id: 'moonwalk', from: T(109, 42, 40), to: T(109, 43, 40), seconds: 50, realTime: [{ from: T(109, 42, 50), to: T(109, 43, 40) }] },
  { id: 'flag', from: T(110, 9, 50), to: T(110, 17, 30), seconds: 85, maxRate: 60, realTime: [{ from: T(110, 10, 0), to: T(110, 11, 5) }, { from: T(110, 17, 12), to: T(110, 17, 30) }] },
  { id: 'experiments', from: T(111, 4, 40), to: T(111, 5, 20), seconds: 35, realTime: [{ from: T(111, 4, 45), to: T(111, 5, 20) }] },
  { id: 'columbiaAlone', from: T(111, 40), to: T(124, 10), seconds: 20, maxRate: 90 },
  { id: 'liftoff', from: T(124, 21, 40.79), to: T(124, 40), seconds: 85, maxRate: 90, realTime: [around(T(124, 22, 0.79), 20, 50)] },
  { id: 'rendezvous', from: T(127, 50), to: T(130, 11, 30), seconds: 80, maxRate: 90, realTime: [around(T(128, 3), 20, 15), around(T(130, 9, 31.2), 4, 20)] },
  { id: 'tei', from: T(135, 23, 32), to: T(194, 40), seconds: 40, realTime: [around(T(135, 23, 42.28), 10.28, 20)] },
  { id: 'entry', from: T(194, 48, 50), to: T(195, 3, 5.7), seconds: 80, realTime: [around(T(194, 49, 12.7), 22.7, 15), around(T(195, 3, 5.7), 15, 0)] },
]
