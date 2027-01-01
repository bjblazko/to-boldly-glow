import { expect, test } from 'vitest'
import { largeEnough, piecesOf } from '../src/largeEnough'

// A flat rectangle of two triangles that share no corner by number, only by place.
const rectangle = (x: number, long: number, thick: number) => [x, 0, 0, x + long, 0, 0, x + long, thick, 0, x, 0, 0, x + long, thick, 0, x, thick, 0]
const mesh = (...pieces: number[][]) => {
  const positions = pieces.flat()
  const count = positions.length / 3
  return { positions, normals: positions.map(() => 0), uvs: Array.from({ length: count * 2 }, () => 0), colors: [], indices: Array.from({ length: count }, (_, i) => i) }
}

test('triangles that meet are one piece', () => {
  expect(piecesOf(mesh(rectangle(0, 2, 1), rectangle(10, 2, 1)))).toEqual([[0, 3], [6, 9]])
})

test('what is too short or too thin is left out', () => {
  const kept = largeEnough(mesh(rectangle(0, 2, 1), rectangle(10, 0.5, 0.5), rectangle(20, 2, 0.05)), 1.2, 0.12)
  expect(kept.indices).toHaveLength(6)
  expect(Math.max(...kept.positions)).toBe(2)
})
