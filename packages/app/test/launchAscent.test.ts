import { describe, expect, it } from 'vitest'
import { realApollo11Trajectory } from './support/apollo11Files'
import { padFrame, STANDING_M } from '../src/missions/apollo11/launchSite'

const trajectory = realApollo11Trajectory()
const distance = (a: number[], b: number[]) => Math.hypot(...a.map((v, k) => v - b[k]))
const DEG = Math.PI / 180

describe("the tour's launch from pad 39A", () => {
  it('stands on the pad, turning with Earth, until it moves', () => {
    for (const get of [-20, 0]) {
      const frame = padFrame(get)
      const expected = frame.place.map((v, k) => v + (frame.up[k] * STANDING_M) / 1000)
      expect(distance(trajectory.columbia(get)!, expected)).toBeLessThan(0.001)
    }
    // Earth turns the pad some 400 m/s eastward.
    expect(distance(trajectory.columbia(-20)!, trajectory.columbia(-10)!)).toBeGreaterThan(3.5)
  })

  it('lies on the ground where the pad is: 28.6 N, 80.6 W, the ellipsoid there under it', () => {
    const { place } = padFrame(0)
    expect(Math.hypot(...place)).toBeGreaterThan(6372.5)
    expect(Math.hypot(...place)).toBeLessThan(6374)
  })

  it('climbs without a jump into the parking orbit, 190 km up at the cutoff', () => {
    for (let get = 1; get < 720; get += 1) {
      const [a, b] = [trajectory.columbia(get - 0.5)!, trajectory.columbia(get + 0.5)!]
      // At most orbital speed and a bit.
      expect(distance(a, b), `at ${get} s`).toBeLessThan(8.2)
    }
    const cutoff = 699.33
    expect(Math.hypot(...trajectory.columbia(cutoff)!) - 6378).toBeGreaterThan(185)
  })

  it('pitches over as the engines pushed it', () => {
    expect(trajectory.ascent(5)!.pitch).toBeLessThan(0.01)
    expect(trajectory.ascent(160)!.pitch / DEG).toBeGreaterThan(66)
    expect(trajectory.ascent(10_000)).toBeNull()
  })
})
