import { asteroidPopulation, FLOATS_PER_ASTEROID, POPULATION_COUNTS } from '../../app/src/smallBodies/asteroidPopulation'
import { SMALL_BODIES } from '../../app/src/smallBodies/smallBodyCatalog'
import { save, saveJson } from './assets'

// The web app's belts, comets and dwarf planets, for the hologram: `asteroids.bin` the orbits of
// one asteroid in every `ONE_IN` (each group as strong as it is there), `small.json` the named ones.

const ONE_IN = 3

export function thinned(all: Float32Array, oneIn: number): Float32Array {
  const kept: number[] = []
  for (let i = 0; i < all.length / FLOATS_PER_ASTEROID; i += oneIn) kept.push(...all.subarray(i * FLOATS_PER_ASTEROID, (i + 1) * FLOATS_PER_ASTEROID))
  return new Float32Array(kept)
}

export function exportSmallBodies(): void {
  const all = asteroidPopulation()
  const count = Object.values(POPULATION_COUNTS).reduce((sum, n) => sum + n, 0)
  if (all.length !== count * FLOATS_PER_ASTEROID) throw new Error('the asteroids are laid out otherwise')
  save('asteroids.bin', thinned(all, ONE_IN))
  const named = SMALL_BODIES.map(({ id, kind, orbit, radiusKm, color }) => ({ id, kind, radiusKm, color, ...orbit }))
  saveJson('small.json', named)
}
