import { execFileSync, spawnSync } from 'node:child_process'
import { createWriteStream, existsSync, mkdirSync, renameSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import type { ReadableStream } from 'node:stream/web'
import { fileURLToPath } from 'node:url'
import { TOUR_RADIO, TOUR_SOUNDS, type RadioStretch, type TourSound } from './apollo/tourSounds'

// Fetches the Apollo 11 tour's recorded sounds (apollo/tourSounds.ts) into the cache, cuts each,
// evens its loudness and encodes it (Opus WebM, MP3; stereo) into the app, its ends crossfaded so
// it loops without a seam. `npm run fetch-apollo11-sounds`; the output is committed, the sources not.

const HERE = dirname(fileURLToPath(import.meta.url))
const CACHE = join(HERE, '../cache/apollo11-sounds')
const OUT = join(HERE, '../../app/public/audio/apollo11/sound')
const FFMPEG = existsSync('/opt/homebrew/bin/ffmpeg') ? '/opt/homebrew/bin/ffmpeg' : 'ffmpeg'
// The loop's seam: its last seconds faded over its first.
const SEAM_SECONDS = 3

// Each source in a directory of its own (downloads are untrusted data); fetched once - of a long
// one, only its first `bytes`.
async function cached(url: string, bytes?: number): Promise<string> {
  const directory = join(CACHE, basename(url).replace(/\.[^.]+$/, ''))
  const file = join(directory, basename(url))
  if (existsSync(file)) return file
  mkdirSync(directory, { recursive: true })
  const response = await fetch(url, bytes ? { headers: { Range: `bytes=0-${bytes - 1}` } } : undefined)
  if (!response.ok || !response.body) throw new Error(`${url}: ${response.status}`)
  await pipeline(Readable.fromWeb(response.body as ReadableStream), createWriteStream(`${file}.part`))
  renameSync(`${file}.part`, file)
  return file
}

// The stretch and the seconds after it, the tail crossfaded onto the head: a loop of (to - from) s.
function cut(source: string, sound: TourSound): void {
  const target = join(OUT, sound.name)
  const length = sound.to - sound.from
  const filter = [
    `[0:a]atrim=0:${length},asetpts=N/SR/TB[body]`,
    `[0:a]atrim=${length}:${length + SEAM_SECONDS},asetpts=N/SR/TB,afade=t=out:d=${SEAM_SECONDS}[tail]`,
    `[body]afade=t=in:d=${SEAM_SECONDS}[faded]`,
    `[faded][tail]amix=inputs=2:duration=first:normalize=0,loudnorm=I=${sound.loudness}:TP=-1.5:LRA=11,asplit=2[opus][mp3]`,
  ].join(';')
  execFileSync(FFMPEG, [
    '-loglevel', 'error', '-y', '-ss', String(sound.from), '-t', String(length + SEAM_SECONDS), '-i', source, '-filter_complex', filter, '-map_metadata', '-1',
    '-map', '[opus]', '-ac', '2', '-ar', '48000', '-c:a', 'libopus', '-b:a', '96k', `${target}.webm`,
    '-map', '[mp3]', '-ac', '2', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '128k', `${target}.mp3`,
  ])
}

// A stretch of radio as it was: mono, faded in and out a little, set by its loudest words (not by its
// average: a stretch mostly of the tape's hiss would have the hiss raised), in the radio's band.
function cutRadio(source: string, radio: RadioStretch): void {
  const target = join(OUT, radio.name)
  const length = radio.to - radio.from
  // Trimmed after decoding: seeking in an MP3 lands seconds off.
  const trim = `atrim=start=${radio.from}:end=${radio.to},asetpts=PTS-STARTPTS,highpass=f=150,lowpass=f=4000`
  const filter = `${trim},volume=${-2 + (radio.gain ?? 0) - peakDb(source, trim)}dB,afade=t=in:d=0.3,afade=t=out:st=${length - 0.4}:d=0.4,asplit=2[opus][mp3]`
  execFileSync(FFMPEG, [
    '-loglevel', 'error', '-y', '-i', source, '-filter_complex', `[0:a]${filter}`, '-map_metadata', '-1',
    '-map', '[opus]', '-ac', '1', '-ar', '48000', '-c:a', 'libopus', '-b:a', '40k', `${target}.webm`,
    '-map', '[mp3]', '-ac', '1', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '64k', `${target}.mp3`,
  ])
}

// The loudest peak of a stretch (dB below full scale; ffmpeg's volumedetect reports it on stderr).
function peakDb(source: string, trim: string): number {
  const run = spawnSync(FFMPEG, ['-hide_banner', '-i', source, '-af', `${trim},volumedetect`, '-f', 'null', '-'], { encoding: 'utf8' })
  const peak = /max_volume: (-?[\d.]+) dB/.exec(run.stderr)
  if (!peak) throw new Error(`${source}: no peak found`)
  return Number(peak[1])
}

if (import.meta.url === `file://${process.argv[1]}`) {
  mkdirSync(OUT, { recursive: true })
  // Only the named ones, if any are named.
  const only = process.argv.slice(2)
  const wanted = (name: string) => only.length === 0 || only.includes(name)
  for (const sound of TOUR_SOUNDS.filter((s) => wanted(s.name))) {
    cut(await cached(sound.source, sound.bytes), sound)
    console.log(`${sound.name}: ${sound.to - sound.from} s`)
  }
  for (const radio of TOUR_RADIO.filter((r) => wanted(r.name))) {
    cutRadio(await cached(radio.source, radio.bytes), radio)
    console.log(`${radio.name}: ${radio.to - radio.from} s`)
  }
}
