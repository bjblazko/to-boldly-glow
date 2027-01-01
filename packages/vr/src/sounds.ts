import { ASSETS } from './assets'
import { writeFileSync } from 'node:fs'

// The app's own small sounds, computed: a tick when the pointer finds something, a soft chord when
// it is chosen, and the quiet, slowly breathing pad heard in space (its end meets its beginning).

export const RATE = 32_000

export function wav(samples: Float32Array): Buffer {
  const data = Buffer.alloc(44 + samples.length * 2)
  data.write('RIFF', 0)
  data.writeUInt32LE(36 + samples.length * 2, 4)
  data.write('WAVEfmt ', 8)
  const format: [number, number][] = [[16, 4], [1, 2], [1, 2], [RATE, 4], [RATE * 2, 4], [2, 2], [16, 2]]
  let at = 16
  for (const [value, size] of format) at = size === 4 ? data.writeUInt32LE(value, at) : data.writeUInt16LE(value, at)
  data.write('data', 36)
  data.writeUInt32LE(samples.length * 2, 40)
  samples.forEach((sample, i) => data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, sample)) * 32_000), 44 + i * 2))
  return data
}

const made = (seconds: number, at: (t: number) => number) => Float32Array.from({ length: Math.round(seconds * RATE) }, (_, i) => at(i / RATE))
const ring = (t: number, hertz: number, fade: number) => Math.sin(2 * Math.PI * hertz * t) * Math.exp(-t / fade) * Math.min(1, t * 400)

// Whole numbers of waves in the loop, so it closes: every tone and every swell is rounded to that.
const LOOP = 48
const whole = (hertz: number) => Math.round(hertz * LOOP) / LOOP
const CHORD: [hertz: number, loud: number, swells: number, from: number][] = [
  [55, 0.3, 2, 0], [82.41, 0.24, 3, 0.4], [110, 0.2, 5, 0.1], [164.81, 0.14, 4, 0.7], [220, 0.08, 7, 0.3], [246.94, 0.07, 3, 0.55], [329.63, 0.05, 5, 0.85], [415.3, 0.03, 4, 0.2],
]

function pad(t: number): number {
  let sum = 0
  for (const [hertz, loud, swells, from] of CHORD) {
    const swell = 0.5 - 0.5 * Math.cos(2 * Math.PI * ((swells * t) / LOOP + from))
    sum += loud * swell * (Math.sin(2 * Math.PI * whole(hertz) * t) + 0.6 * Math.sin(2 * Math.PI * whole(hertz * 1.003) * t))
  }
  return sum * 0.45
}

export function exportSounds(): void {
  const write = (name: string, samples: Float32Array) => writeFileSync(`${ASSETS}audio/${name}.wav`, wav(samples))
  write('tick', made(0.09, (t) => 0.25 * ring(t, 1760, 0.015)))
  write('chosen', made(0.9, (t) => 0.22 * (ring(t, 659.26, 0.16) + ring(Math.max(0, t - 0.07), 987.77, 0.2) + 0.6 * ring(Math.max(0, t - 0.14), 1318.5, 0.24))))
  write('space', made(LOOP, pad))
}
