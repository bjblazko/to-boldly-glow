import type { State, Vec3 } from './propagate'

// The burn that takes a craft from `from` to `target` at the time `arrive` (a Lambert problem in a
// real gravity field, solved by shooting): Newton's method on the velocity change, its Jacobian by
// finite differences. `fly` carries a state forward to a time. Returns the state just after the burn.

const NUDGE = 1e-4
const CLOSE_KM = 0.001

type Fly = (from: State, until: number) => State

const plus = (a: readonly number[], b: readonly number[]): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]

function solve3(m: number[][], b: number[]): Vec3 {
  const det = (a: number[][]) => a[0][0] * (a[1][1] * a[2][2] - a[1][2] * a[2][1]) - a[0][1] * (a[1][0] * a[2][2] - a[1][2] * a[2][0]) + a[0][2] * (a[1][0] * a[2][1] - a[1][1] * a[2][0])
  const d = det(m)
  return [0, 1, 2].map((column) => det(m.map((row, i) => row.map((value, j) => (j === column ? b[i] : value)))) / d) as Vec3
}

export function intercept(fly: Fly, from: State, arrive: number, target: Vec3): State {
  let burnt = from
  const miss = (state: State) => fly(state, arrive).position.map((value, k) => value - target[k])
  for (let i = 0; i < 10; i++) {
    const error = miss(burnt)
    if (Math.hypot(...error) < CLOSE_KM) break
    // Column k: how the miss changes with the velocity's k-th component.
    const columns = [0, 1, 2].map((k) => {
      const nudged = miss({ ...burnt, velocity: plus(burnt.velocity, [0, 1, 2].map((j) => (j === k ? NUDGE : 0))) })
      return nudged.map((value, j) => (value - error[j]) / NUDGE)
    })
    const jacobian = [0, 1, 2].map((row) => [0, 1, 2].map((column) => columns[column][row]))
    const step = solve3(jacobian, error)
    burnt = { ...burnt, velocity: plus(burnt.velocity, step.map((value) => -value)) }
  }
  return burnt
}
