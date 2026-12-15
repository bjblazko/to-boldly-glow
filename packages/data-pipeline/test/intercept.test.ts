import { describe, expect, it } from 'vitest'
import { intercept } from '../src/apollo/trajectory/intercept'
import { integrate, type State } from '../src/apollo/trajectory/propagate'

// A point mass (km, s): GM of the Moon.
const GM = 4902.8
const gravity = (r: readonly number[]) => {
  const d = Math.hypot(...r)
  return r.map((value) => (-GM * value) / d ** 3) as [number, number, number]
}
const fly = (from: State, until: number) => integrate(from, until, { step: 5, acceleration: (_t, r) => gravity(r) })

describe('intercept', () => {
  it('finds the burn that takes a craft in a low orbit to a point ahead and above at a given time', () => {
    const r = 1738 + 80
    const from: State = { t: 0, position: [r, 0, 0], velocity: [0, Math.sqrt(GM / r), 0] }
    const target: [number, number, number] = [0, 1738 + 110, 0]
    const burnt = intercept(fly, from, 2400, target)
    const end = fly(burnt, 2400)
    expect(Math.hypot(...end.position.map((value, k) => value - target[k]))).toBeLessThan(0.002)
  })
})
