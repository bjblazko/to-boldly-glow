import { describe, expect, it } from 'vitest'
import { setTourTime } from '../src/camera/tour/tourTime'
import { SimulationClock } from '../src/time/simulationClock'

describe('the clock on the grand tour', () => {
  it('runs in real time, whatever rate the user had set', () => {
    for (const rate of [-86_400, 0.5, 31_556_952]) {
      const clock = new SimulationClock(new Date(), rate)
      clock.pause()
      setTourTime(clock)
      expect(clock.getTimeScale()).toBe(1)
      expect(clock.isPaused()).toBe(false)
    }
  })
})
