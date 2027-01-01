import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { AudioClipPlayer } from '../src/narration/audioClipPlayer'

// An audio element that starts only when told to; a pause breaks off a start still under way, as in
// the browser.
class SlowAudio extends EventTarget {
  static last: SlowAudio
  preload = ''
  src = ''
  muted = false
  currentTime = 0
  paused = true
  private breakOff: ((error: Error) => void) | null = null

  constructor() {
    super()
    SlowAudio.last = this
  }

  play(): Promise<void> {
    this.paused = false
    return new Promise((_, reject) => (this.breakOff = reject))
  }

  pause(): void {
    this.paused = true
    this.refuse('AbortError')
  }

  refuse(name: string): void {
    this.breakOff?.(new DOMException('', name))
    this.breakOff = null
  }
}

beforeEach(() => {
  vi.stubGlobal('Audio', SlowAudio)
})
afterEach(() => {
  vi.unstubAllGlobals()
})

const clip = (name: string) => ({ url: `${name}.webm`, seconds: 10, text: name })
const settled = () => new Promise((resolve) => setTimeout(resolve))

test('a clip broken off before it started does not silence the next one', async () => {
  const player = new AudioClipPlayer()
  player.play(clip('first'), () => {})
  player.play(clip('second'), () => {})
  await settled()
  expect(SlowAudio.last.src).toBe('second.webm')
  expect(SlowAudio.last.paused).toBe(false)
  player.stop()
})

test('a clip held before it started is heard when it goes on', async () => {
  const player = new AudioClipPlayer()
  player.play(clip('first'), () => {})
  player.pause()
  await settled()
  player.resume()
  await settled()
  expect(SlowAudio.last.paused).toBe(false)
  player.stop()
})

test('a clip the browser refuses to play goes on silently', async () => {
  const player = new AudioClipPlayer()
  player.play(clip('first'), () => {})
  SlowAudio.last.refuse('NotAllowedError')
  await settled()
  expect(SlowAudio.last.paused).toBe(true)
  player.stop()
})
