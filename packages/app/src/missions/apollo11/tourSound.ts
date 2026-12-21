import { TourRadio } from './tourRadio'
import type { KnockKind, RadioClip } from './tourSoundEvents'
import type { SoundLevels } from './tourSoundMix'
import { CabinHum, knock, noiseBuffer, rcsPulse } from './tourSynth'

// Plays the Apollo 11 tour's sound (tourSoundMix.ts sets the levels): the recordings looped under
// gains and filters, the cabin and the knocks made here (tourSynth.ts), the countdown once, the
// radio in step with the mission clock (tourRadio.ts). Made on the tour's start - a click, so the
// browser lets it sound. Its files come from the app itself (public/audio/apollo11), nothing from
// elsewhere.

const URL = 'audio/apollo11'
const SMOOTHING = 0.08
// Each layer's loudness at level 1.
const GAIN = { marsh: 1.6, roar: 1.1, hull: 1.3, cabin: 0.5, rcs: 0.7, knock: 0.9, radio: 1 }
// While the radio speaks, the engines step back to this.
const UNDER_RADIO = 0.55
// The rumble through the structure: only the lowest of the roar.
const HULL_CUTOFF = 160
const MASTER = 0.8
// Under the narrator's voice: the radio and the engines heard on, well below it.
const UNDER_VOICE = 0.4

interface Loop {
  source: AudioBufferSourceNode
  gain: GainNode
  filter?: BiquadFilterNode
}

type Recording = 'marsh' | 'saturnRoar' | 'countdown'
const FILES: Record<Recording, string> = { marsh: 'sound/marsh', saturnRoar: 'sound/saturnRoar', countdown: 'launch' }

interface Playing {
  ctx: AudioContext
  master: GainNode
  noise: AudioBuffer
  cabin: CabinHum
  radio: TourRadio
  // The made sounds' buses.
  rcs: GainNode
  knocks: GainNode
  loops: { marsh: Loop; roar: Loop; hull: Loop } | null
  nextPulse: number
}

export class TourSound {
  private playing: Playing | null = null
  private readonly buffers = new Map<Recording, AudioBuffer>()
  private enabled = true
  private speaking = false

  // Begun on the tour's start; the recordings load meanwhile, each layer sounding once it has.
  start(): void {
    if (this.playing) return
    const ctx = new AudioContext()
    const master = ctx.createGain()
    master.gain.value = this.enabled ? MASTER : 0
    master.connect(ctx.destination)
    const noise = noiseBuffer(ctx)
    const radio = new TourRadio(ctx, gainInto(ctx, master, GAIN.radio))
    const cabin = new CabinHum(ctx, gainInto(ctx, master, GAIN.cabin), noise)
    this.playing = { ctx, master, noise, cabin, radio, rcs: gainInto(ctx, master, GAIN.rcs), knocks: gainInto(ctx, master, GAIN.knock), loops: null, nextPulse: 0 }
    void this.load(this.playing)
  }

  stop(): void {
    this.playing?.radio.close()
    void this.playing?.ctx.close()
    this.playing = null
  }

  setEnabled(on: boolean): void {
    this.enabled = on
    this.level()
  }

  // While the narrator speaks the tour's sound steps back under the voice.
  underVoice(speaking: boolean): void {
    this.speaking = speaking
    this.level()
  }

  private level(): void {
    const p = this.playing
    if (p) p.master.gain.setTargetAtTime(this.enabled ? MASTER * (this.speaking ? UNDER_VOICE : 1) : 0, p.ctx.currentTime, 0.3)
  }

  // Paused, the tour is silent.
  hold(paused: boolean): void {
    const p = this.playing
    if (!p) return
    if (paused) p.radio.off()
    if (paused && p.ctx.state === 'running') void p.ctx.suspend()
    if (!paused && p.ctx.state === 'suspended') void p.ctx.resume()
  }

  update(levels: SoundLevels, radio: { clip: RadioClip; offset: number } | null): void {
    const p = this.playing
    if (!p) return
    const now = p.ctx.currentTime
    p.radio.tune(radio)
    p.cabin.set(levels.cabin, levels.cabinTone, now)
    this.pulse(p, levels.rcs)
    if (p.loops) mixLoops(p.loops, levels, now, p.radio.playing ? UNDER_RADIO : 1)
  }

  // A knock through the hull, now.
  knock(kind: KnockKind, size: number): void {
    const p = this.playing
    if (p) knock(p.ctx, p.knocks, p.noise, { kind, size })
  }

  // A recording from the time, once, now (the countdown).
  say(recording: 'countdown'): void {
    const buffer = this.buffers.get(recording)
    const p = this.playing
    if (!p || !buffer) return
    const source = p.ctx.createBufferSource()
    source.buffer = buffer
    source.connect(p.master)
    source.start()
  }

  // The thrusters pulsing while they fire, as the autopilot fires them: short single bursts - now and
  // then two close together - with pauses between them, not a rattle.
  private pulse(p: Playing, level: number): void {
    const now = p.ctx.currentTime
    if (level <= 0 || now < p.nextPulse) return
    rcsPulse(p.ctx, p.rcs, p.noise, level)
    p.nextPulse = now + (Math.random() < 0.25 ? 0.12 : 0.6 + Math.random())
  }

  private async load(p: Playing): Promise<void> {
    await Promise.all((Object.keys(FILES) as Recording[]).map(async (recording) => {
      const buffer = this.buffers.get(recording) ?? (await decoded(p.ctx, FILES[recording]))
      if (buffer) this.buffers.set(recording, buffer)
    }))
    if (this.playing !== p) return
    p.loops = { marsh: this.loop(p, 'marsh'), roar: this.loop(p, 'saturnRoar', 20000), hull: this.loop(p, 'saturnRoar', HULL_CUTOFF) }
  }

  // A recording looped, silent until its level is set; through a low-pass if `cutoff` is given.
  private loop(p: Playing, recording: Recording, cutoff?: number): Loop {
    const source = p.ctx.createBufferSource()
    source.buffer = this.buffers.get(recording) ?? null
    source.loop = true
    const gain = p.ctx.createGain()
    gain.gain.value = 0
    const filter = cutoff === undefined ? undefined : p.ctx.createBiquadFilter()
    if (filter) filter.frequency.value = cutoff!
    source.connect(filter ?? gain)
    filter?.connect(gain)
    gain.connect(p.master)
    // Each loop from its own place: the two from one recording not in step.
    source.start(0, cutoff === HULL_CUTOFF ? 37 : 0)
    return { source, gain, filter }
  }
}

function mixLoops(loops: { marsh: Loop; roar: Loop; hull: Loop }, levels: SoundLevels, now: number, duck: number): void {
  loops.marsh.gain.gain.setTargetAtTime(levels.marsh * GAIN.marsh, now, SMOOTHING * 4)
  loops.roar.gain.gain.setTargetAtTime(levels.roar * GAIN.roar * duck, now, SMOOTHING)
  loops.roar.filter!.frequency.setTargetAtTime(levels.roarCutoff, now, SMOOTHING)
  loops.roar.source.playbackRate.setTargetAtTime(levels.roarSpeed, now, SMOOTHING * 4)
  loops.hull.gain.gain.setTargetAtTime(levels.hull * GAIN.hull * duck, now, SMOOTHING)
  loops.hull.source.playbackRate.setTargetAtTime(levels.roarSpeed, now, SMOOTHING * 4)
}

function gainInto(ctx: AudioContext, out: AudioNode, level: number): GainNode {
  const gain = ctx.createGain()
  gain.gain.value = level
  gain.connect(out)
  return gain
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
