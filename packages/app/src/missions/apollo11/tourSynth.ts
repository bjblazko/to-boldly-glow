import type { KnockKind } from './tourSoundEvents'

// The tour's sounds made in the browser, where no recording is to be had: the cabin's hum, the
// thrusters' pulses and the knocks through the hull, all from noise and a few tones.

// A few seconds of white noise, looped or cut from by every sound here.
export function noiseBuffer(ctx: BaseAudioContext, seconds = 3): AudioBuffer {
  const buffer = ctx.createBuffer(1, Math.round(ctx.sampleRate * seconds), ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  return buffer
}

function withFilter(ctx: BaseAudioContext, type: BiquadFilterType, frequency: number, q: number): BiquadFilterNode {
  const node = ctx.createBiquadFilter()
  node.type = type
  node.frequency.value = frequency
  node.Q.value = q
  return node
}

// A gain that rises at `when` to `peak` within `attack` and dies away with `decay` (time constant).
function envelope(ctx: BaseAudioContext, when: number, shape: { peak: number; attack: number; decay: number }): GainNode {
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0, when)
  gain.gain.linearRampToValueAtTime(shape.peak, when + shape.attack)
  gain.gain.setTargetAtTime(0, when + shape.attack, shape.decay)
  return gain
}

function gainOf(ctx: BaseAudioContext, level: number): GainNode {
  const gain = ctx.createGain()
  gain.gain.value = level
  return gain
}

// A burst of noise through a filter, enveloped: the stuff of every knock.
function burst(ctx: BaseAudioContext, out: AudioNode, noise: AudioBuffer, shape: { when: number; type: BiquadFilterType; frequency: number; q?: number; peak: number; attack: number; decay: number }): void {
  const source = ctx.createBufferSource()
  source.buffer = noise
  const band = withFilter(ctx, shape.type, shape.frequency, shape.q ?? 0.7)
  const gain = envelope(ctx, shape.when, shape)
  source.connect(band).connect(gain).connect(out)
  source.start(shape.when, Math.random() * (noise.duration - 1))
  source.stop(shape.when + shape.attack + shape.decay * 7)
}

// A low thump: a sine falling in pitch.
function thump(ctx: BaseAudioContext, out: AudioNode, when: number, shape: { from: number; to: number; peak: number; decay: number }): void {
  const tone = ctx.createOscillator()
  tone.frequency.setValueAtTime(shape.from, when)
  tone.frequency.exponentialRampToValueAtTime(shape.to, when + shape.decay * 2)
  const gain = envelope(ctx, when, { ...shape, attack: 0.004 })
  tone.connect(gain).connect(out)
  tone.start(when)
  tone.stop(when + shape.decay * 7)
}

// A thruster's pulse heard through the hull: a short dull pop.
export function rcsPulse(ctx: BaseAudioContext, out: AudioNode, noise: AudioBuffer, size: number): void {
  const when = ctx.currentTime
  burst(ctx, out, noise, { when, type: 'bandpass', frequency: 260 + Math.random() * 120, q: 1.4, peak: 0.9 * size, attack: 0.003, decay: 0.035 })
  thump(ctx, out, when, { from: 140, to: 80, peak: 0.35 * size, decay: 0.04 })
}

// A knock through the hull, now.
export function knock(ctx: BaseAudioContext, out: AudioNode, noise: AudioBuffer, { kind, size }: { kind: KnockKind; size: number }): void {
  const when = ctx.currentTime
  if (kind === 'bang') {
    burst(ctx, out, noise, { when, type: 'lowpass', frequency: 2400, peak: 1.4 * size, attack: 0.002, decay: 0.12 })
    burst(ctx, out, noise, { when, type: 'lowpass', frequency: 300, peak: 1.2 * size, attack: 0.005, decay: 0.35 })
    thump(ctx, out, when, { from: 70, to: 32, peak: 1.2 * size, decay: 0.3 })
  } else if (kind === 'clunk') {
    thump(ctx, out, when, { from: 110, to: 60, peak: 0.9 * size, decay: 0.12 })
    // The latches catching one after another (twelve round the ring).
    for (let latch = 0; latch < 12; latch++) {
      const at = when + 0.25 + latch * 0.045 + Math.random() * 0.03
      burst(ctx, out, noise, { when: at, type: 'bandpass', frequency: 900 + Math.random() * 500, q: 5, peak: 0.8 * size, attack: 0.002, decay: 0.03 })
    }
  } else {
    burst(ctx, out, noise, { when, type: 'lowpass', frequency: 700, peak: 0.9 * size, attack: 0.06, decay: 0.6 })
  }
}

// The cabin's hum: fans and pumps, a broad hiss over a low tone.
export class CabinHum {
  private readonly gain: GainNode
  private readonly band: BiquadFilterNode

  constructor(ctx: BaseAudioContext, out: AudioNode, noise: AudioBuffer) {
    this.gain = gainOf(ctx, 0)
    const source = ctx.createBufferSource()
    source.buffer = noise
    source.loop = true
    this.band = withFilter(ctx, 'lowpass', 480, 0.5)
    source.connect(this.band).connect(gainOf(ctx, 0.12)).connect(this.gain)
    // The pumps' and fans' tones.
    for (const [frequency, level] of [[118, 0.05], [236, 0.02], [402, 0.008]] as const) {
      const tone = ctx.createOscillator()
      tone.frequency.value = frequency
      tone.connect(gainOf(ctx, level)).connect(this.gain)
      tone.start()
    }
    this.gain.connect(out)
    source.start()
  }

  set(level: number, tone: number, now: number): void {
    this.gain.gain.setTargetAtTime(level, now, 0.5)
    this.band.frequency.setTargetAtTime(tone, now, 0.5)
  }
}
