import type { TourStation } from './apollo11Clock'
import { APOLLO11_FILM_STATIONS } from './apollo11FilmStations'
import { APOLLO11_STATIONS } from './apollo11Stations'

// The Apollo 11 tour as it is played: the tour (narrated, its panel and bar) or the film (its
// cinema cut, nothing but the picture and the sound) - their stations, and where each starts (s).
export interface Apollo11Cut {
  film: boolean
  stations: TourStation[]
  starts: number[]
}

function cut(film: boolean, stations: TourStation[]): Apollo11Cut {
  return { film, stations, starts: stations.map((_, i) => stations.slice(0, i).reduce((sum, station) => sum + station.seconds, 0)) }
}

export const TOUR_CUT = cut(false, APOLLO11_STATIONS)
// The film never speeds time up: its waits are cut, in takes at real time.
export const FILM_CUT = cut(true, APOLLO11_FILM_STATIONS.map((station) => ({ ...station, realOnly: true })))
