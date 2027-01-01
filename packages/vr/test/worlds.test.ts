import { expect, it } from 'vitest'
import { PLANETS } from '../../app/src/solarSystem/bodies'
import { placeAu, toWorld } from '../src/exportSky'

it('lays the ecliptic flat, its north up, without mirroring it', () => {
  const [x, y, z] = [toWorld([1, 0, 0]), toWorld([0, 1, 0]), toWorld([0, 0, 1])]
  expect(z).toEqual([0, 1, -0])
  const cross = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]
  cross.forEach((value, i) => expect(value).toBeCloseTo(z[i], 9))
})

// The app draws a smooth curve (Godot's cubic_interpolate) through 72 places a round: it must not
// stray from the real way.
it('needs no more places for a planet than it exports', () => {
  const cubic = ([a, b, c, d]: number[], t: number) => 0.5 * (b * 2 + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)
  for (const planet of PLANETS) {
    const step = planet.siderealPeriodDays! / 72
    for (const day of [1000, 9850]) {
      const points = [-1, 0, 1, 2].map((i) => placeAu(planet, day + i * step))
      const real = placeAu(planet, day + 0.4 * step)
      const off = Math.hypot(...[0, 1, 2].map((k) => cubic(points.map((p) => p[k]), 0.4) - real[k]))
      expect(off / Math.hypot(...real)).toBeLessThan(0.0005)
    }
  }
})
