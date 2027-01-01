import { LANDING_SITE, LUNAR_ORBIT_RADIUS, MOON_DISTANCE, ROUTE_EARTH, ROUTE_EARTH_RADIUS, ROUTE_MOON, ROUTE_MOON_RADIUS, eaglePoint, routePoint } from '../../app/src/learn/apolloRoute/routeGeometry'
import { Trajectory } from '../../app/src/spacecraft/trajectory'
import { bytes, saveJson } from './assets'
import { toWorld } from './exportSky'

// The two Voyagers' real ways (AU, the worlds' axes), and Apollo 11's as the lesson draws it: the
// Earth in the middle, its radius 1, the drawing's plane lying flat.

const round = (value: number) => Math.round(value * 1e4) / 1e4

function voyager(id: string) {
  const trajectory = new Trajectory(new Float32Array(bytes(`data/voyager/${id}.trajectory.bin`)))
  const { firstDay, lastDay } = trajectory
  // Closer together at first, when it turns from planet to planet.
  const days = Array.from({ length: 700 }, (_, i) => firstDay + (lastDay - firstDay) * (i / 699) ** 1.6)
  return days.map((day) => {
    const { x, y, z } = trajectory.positionAt(day)
    return [round(day), ...toWorld([x, y, z]).map(round)]
  })
}

const flat = (point: ArrayLike<number>) => [0, 1].map((axis) => round((point[axis] - ROUTE_EARTH[axis]) / ROUTE_EARTH_RADIUS))
const sampled = (at: (progress: number) => ArrayLike<number>, to: number, count: number) => Array.from({ length: count + 1 }, (_, i) => flat(at((to * i) / count)))

export function exportRoutes(): void {
  saveJson('voyagers.json', { voyager1: voyager('voyager1'), voyager2: voyager('voyager2') })
  saveJson('flightpath.json', {
    // Progress 0 to 5, 200 places to each leg; Eagle's own 0 to 2.
    route: sampled(routePoint, 5, 1000),
    eagle: sampled(eaglePoint, 2, 200),
    moon: flat(ROUTE_MOON),
    moonRadius: round(ROUTE_MOON_RADIUS / ROUTE_EARTH_RADIUS),
    moonDistance: round(MOON_DISTANCE / ROUTE_EARTH_RADIUS),
    lunarOrbit: round(LUNAR_ORBIT_RADIUS / ROUTE_EARTH_RADIUS),
    site: flat(LANDING_SITE),
  })
}
