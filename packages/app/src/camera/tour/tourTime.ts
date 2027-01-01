import type { SimulationClock } from '../../time/simulationClock'

// The grand tour flies in real time, whatever rate the user had set: at a year a second the inner
// planets race round the Sun faster than the ship can catch them.
export function setTourTime(clock: SimulationClock): void {
  clock.play()
  clock.setTimeScale(1)
}
