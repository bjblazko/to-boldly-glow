import { describe, expect, it } from 'vitest'
import { nameSpots } from '../src/learn/vehicle/nameSpots'

const named = (left: number, top: number, width = 100) => ({ frame: { left, top, width: 40, height: 40 }, width, height: 20 })

describe('nameSpots', () => {
  it('puts a lone name above its frame, in the middle', () => {
    expect(nameSpots([named(100, 100)], 6)).toEqual([{ left: 70, top: 74, width: 100, height: 20 }])
  })
  it('puts a neighbour with no room above it below', () => {
    expect(nameSpots([named(100, 100), named(150, 100)], 6)[1].top).toBe(146)
  })
  it('puts the names of a stack beside it', () => {
    const [first, second, third] = nameSpots([named(100, 100), named(100, 141), named(100, 182)], 6)
    expect([first.top, second.left, third.top]).toEqual([74, 146, 228])
  })
  it('keeps a name on the screen', () => {
    expect(nameSpots([named(100, 4)], 6, { left: 0, top: 0, width: 400, height: 400 })[0].top).toBe(50)
  })
})
