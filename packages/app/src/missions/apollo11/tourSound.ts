import type { SoundLevels } from './tourSoundMix'

// Plays the Apollo 11 tour's sound (tourSoundMix.ts sets the levels): the recordings looped under
// gains and filters, and the moments' recordings from the time once each (the countdown). Made on
// the tour's start - a click, so the browser lets it sound. Its files come from the app itself
// (public/audio/apollo11), nothing from elsewhere.

const URL = 'audio/apollo11'
const SMOOTHING = 0.08
// Each layer's loudness at level 1.
const GAIN = { marsh: 1.6, roar: 1.1, hull: 1.3 }
// The rumble through the structure: only the lowest of the roar.
const HULL_CUTOFF = 160
const MASTER = 0.8

interface Loop {
  source: AudioBufferSourceNode
  gain: GainNode
  filter?: BiquadFilterNode
}

type Recording = 'marsh' | 'saturnRoar' | 'countdown'
const FILES: Record<Recording, string> = { marsh: 'sound/marsh', saturnRoar: 'sound/saturnRoar', countdown: 'launch' }

export class TourSound {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private readonly buffers = new Map<Recording, AudioBuffer>()
  private loops: { marsh: Loop; roar: Loop; hull: Loop } | null = null
  private enabled = true

  // Begun on the tour's start; the recordings load meanwhile, each layer sounding once it has.
  start(): void {
    if (this.ctx) return
    this.ctx = new AudioContext()
    this.master = this.ctx.createGain()
    this.master.gain.value = this.enabled ? MASTER : 0
    this.master.connect(this.ctx.destination)
    void this.load()
  }

  stop(): void {
    void this.ctx?.close()
    this.ctx = null
    this.master = null
    this.loops = null
  }

  setEnabled(on: boolean): void {
    this.enabled = on
    if (this.ctx && this.master) this.master.gain.setTargetAtTime(on ? MASTER : 0, this.ctx.currentTime, 0.2)
  }

  // Paused, the tour is silent.
  hold(paused: boolean): void {
    if (!this.ctx) return
    if (paused && this.ctx.state === 'running') void this.ctx.suspend()
    if (!paused && this.ctx.state === 'suspended') void this.ctx.resume()
  }

  update(levels: SoundLevels): void {
    const loops = this.loops
    if (!this.ctx || !loops) return
    const now = this.ctx.currentTime
    loops.marsh.gain.gain.setTargetAtTime(levels.marsh * GAIN.marsh, now, SMOOTHING * 4)
    loops.roar.gain.gain.setTargetAtTime(levels.roar * GAIN.roar, now, SMOOTHING)
    loops.roar.filter!.frequency.setTargetAtTime(levels.roarCutoff, now, SMOOTHING)
    loops.roar.source.playbackRate.setTargetAtTime(levels.roarSpeed, now, SMOOTHING * 4)
    loops.hull.gain.gain.setTargetAtTime(levels.hull * GAIN.hull, now, SMOOTHING)
    loops.hull.source.playbackRate.setTargetAtTime(levels.roarSpeed, now, SMOOTHING * 4)
  }

  // A recording from the time, once, now (the countdown).
  say(recording: 'countdown'): void {
    const buffer = this.buffers.get(recording)
    if (!this.ctx || !this.master || !buffer) return
    const source = this.ctx.createBufferSource()
    source.buffer = buffer
    source.connect(this.master)
    source.start()
  }

  private async load(): Promise<void> {
    const ctx = this.ctx
    if (!ctx) return
    await Promise.all((Object.keys(FILES) as Recording[]).map(async (recording) => {
      const buffer = await decoded(ctx, FILES[recording])
      if (buffer) this.buffers.set(recording, buffer)
    }))
    if (this.ctx !== ctx) return
    this.loops = { marsh: this.loop('marsh'), roar: this.loop('saturnRoar', 20000), hull: this.loop('saturnRoar', HULL_CUTOFF) }
  }

  // A recording looped, silent until its level is set; through a low-pass if `cutoff` is given.
  private loop(recording: Recording, cutoff?: number): Loop {
    const ctx = this.ctx!
    const source = ctx.createBufferSource()
    source.buffer = this.buffers.get(recording) ?? null
    source.loop = true
    const gain = ctx.createGain()
    gain.gain.value = 0
    const filter = cutoff === undefined ? undefined : Object.assign(ctx.createBiquadFilter(), { type: 'lowpass' as const })
    if (filter) filter.frequency.value = cutoff!
    source.connect(filter ?? gain)
    filter?.connect(gain)
    gain.connect(this.master!)
    // Each loop from its own place: the two from one recording not in step.
    source.start(0, cutoff === HULL_CUTOFF ? 37 : 0)
    return { source, gain, filter }
  }
}

// A file of the app's, as Opus where the browser decodes it, MP3 otherwise; null if neither loads.
async function decoded(ctx: AudioContext, name: string): Promise<AudioBuffer | null> {
  for (const extension of ['webm', 'mp3']) {
    try {
      const response = await fetch(`${URL}/${name}.${extension}`)
      if (response.ok) return await ctx.decodeAudioData(await response.arrayBuffer())
    } catch {
      // Not decodable here: the next.
    }
  }
  return null
}
