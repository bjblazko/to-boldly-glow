import { describe, expect, it } from 'vitest'
import { compactWanted, startScreenWanted } from '../src/app/opening'
import { startDistance, startLayout } from '../src/start/startSystem'
import { ephemerisAt } from '../src/time/ephemeris'

describe('the start screen', () => {
  it('opens every time, except for a still start or a link to the compact scale', () => {
    expect(startScreenWanted('')).toBe(true)
    expect(startScreenWanted('?lang=de')).toBe(true)
    expect(startScreenWanted('?tour=off')).toBe(false)
    expect(startScreenWanted('?scale=compact')).toBe(false)
    expect(compactWanted('?tour=off&scale=compact')).toBe(true)
  })

  it('shows all eight planets with their names, none touching the Sun or another', () => {
    const { sun, planets, alwaysShowBodyLabels } = startLayout(ephemerisAt(new Date('2026-12-31T12:00:00Z')), 10)
    expect(planets).toHaveLength(8)
    expect(alwaysShowBodyLabels).toBe(true)
    const reach = planets.map(({ position, radius }) => ({ at: Math.hypot(...position), radius })).sort((a, b) => a.at - b.at)
    reach.reduce((inner, outer) => {
      expect(outer.at - outer.radius).toBeGreaterThan(inner.at + inner.radius)
      return outer
    }, { at: 0, radius: sun.radius })
  })

  it('stands farther off in a narrow picture, but not without end', () => {
    expect(startDistance(1.2)).toBeGreaterThan(startDistance(1.7))
    expect(startDistance(0.46)).toBe(startDistance(0.4))
  })
})
