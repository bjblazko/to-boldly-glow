import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { chromium, type Page } from '@playwright/test'
import { build } from 'esbuild'
import { MUSIC_TRACK_IDS, MUSIC_TRACKS } from '../../app/src/music/musicTracks'
import { ASSETS } from './assets'
import { RATE, wav } from './sounds'

// The web app's three tracks, played by its own synthesizer (music/musicEngine.ts) in a browser
// without a window and kept as loops: Godot has nothing to play them live with.

const STEPS = 16
// Two phrases of sixteen bars, the bar before them for what still rings from it, one after to close
// the loop with.
const FROM_BAR = 15
const BARS = 32
const SEAM_SECONDS = 0.04
const LOUDEST = 0.9

const barSeconds = (bpm: number) => (STEPS * 60) / bpm / 4

// Cuts the loop out: it begins after the first bar, and its first moments come softly out of what
// follows its end - so end and beginning meet.
export function loopOf(samples: Float32Array, from: number, length: number, seam: number): Float32Array {
  const loop = samples.slice(from, from + length)
  for (let i = 0; i < seam; i++) loop[i] = loop[i] * (i / seam) + samples[from + length + i] * (1 - i / seam)
  return loop
}

// No louder than it may be: the synthesizer's peaks go past what a file can hold.
export function levelled(samples: Float32Array, loudest: number): Float32Array {
  const peak = samples.reduce((most, sample) => Math.max(most, Math.abs(sample)), 0)
  return peak > 0 ? samples.map((sample) => (sample * loudest) / peak) : samples
}

const PAGE_CODE = `
import { Performance } from './musicEngine'
import { MUSIC_TRACKS } from './musicTracks'
window.render = async (id, bar, seconds, rate) => {
  let seed = 11
  Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32)
  const ctx = new OfflineAudioContext(1, Math.ceil(seconds * rate), rate)
  const played = new Performance(ctx, ctx.destination, MUSIC_TRACKS[id], bar)
  played.halt()
  played.scheduleThrough(seconds)
  const samples = (await ctx.startRendering()).getChannelData(0)
  const bytes = new Uint8Array(samples.buffer)
  let text = ''
  for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768))
  return btoa(text)
}`

async function synthesizer(): Promise<string> {
  const folder = fileURLToPath(new URL('../../app/src/music', import.meta.url))
  const { outputFiles } = await build({ stdin: { contents: PAGE_CODE, resolveDir: folder, loader: 'js' }, bundle: true, write: false, format: 'iife' })
  return outputFiles[0].text
}

async function played(page: Page, id: keyof typeof MUSIC_TRACKS): Promise<Float32Array> {
  const bar = barSeconds(MUSIC_TRACKS[id].bpm)
  // The engine begins a tenth of a second in.
  const [from, length] = [Math.round((0.1 + bar) * RATE), Math.round(BARS * bar * RATE)]
  const text = await page.evaluate(`render(${JSON.stringify(id)}, ${FROM_BAR}, ${(BARS + 2) * bar + 0.1}, ${RATE})`)
  const data = Buffer.from(text as string, 'base64')
  const samples = new Float32Array(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength))
  return loopOf(samples, from, length, Math.round(SEAM_SECONDS * RATE))
}

export async function exportMusic(): Promise<void> {
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage()
    await page.addScriptTag({ content: await synthesizer() })
    for (const id of MUSIC_TRACK_IDS) writeFileSync(`${ASSETS}audio/music-${id}.wav`, wav(levelled(await played(page, id), LOUDEST)))
  } finally {
    await browser.close()
  }
}
