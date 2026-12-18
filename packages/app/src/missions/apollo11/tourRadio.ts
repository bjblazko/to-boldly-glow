import type { RadioClip } from './tourSoundEvents'

// Plays the radio from the time in step with the tour's mission clock (tourSoundEvents.ts lays the
// clips on it): streamed through an audio element (a clip runs to minutes), into the tour's sound.
// Out of step by more than a moment - jumped, sped up - it is set back in place or stopped.

const URL = 'audio/apollo11'
const SLACK_SECONDS = 0.35

export class TourRadio {
  private readonly audio = new Audio()
  private clip: RadioClip | null = null
  private readonly extension: string

  constructor(ctx: AudioContext, out: AudioNode) {
    this.audio.preload = 'auto'
    this.extension = this.audio.canPlayType('audio/webm; codecs="opus"') ? 'webm' : 'mp3'
    ctx.createMediaElementSource(this.audio).connect(out)
  }

  get playing(): boolean {
    return this.clip !== null && !this.audio.paused
  }

  // On the air: `on` at its offset, or nothing.
  tune(on: { clip: RadioClip; offset: number } | null): void {
    if (!on) return this.off()
    if (this.clip !== on.clip) {
      this.clip = on.clip
      this.audio.src = `${URL}/${on.clip.file}.${this.extension}`
      this.audio.currentTime = on.offset
    }
    if (this.audio.paused) void this.audio.play().catch(() => {})
    // Set back in place only once it plays (not while it loads or seeks).
    const ready = this.audio.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA && !this.audio.seeking
    if (ready && Math.abs(this.audio.currentTime - on.offset) > SLACK_SECONDS) this.audio.currentTime = on.offset
  }

  off(): void {
    if (!this.audio.paused) this.audio.pause()
  }

  close(): void {
    this.off()
    this.audio.removeAttribute('src')
    this.clip = null
  }
}
