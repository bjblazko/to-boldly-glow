// The Apollo 11 tour's storyboard: `npm run storyboard [station ...]` in packages/app renders every
// shot of the tour (or of the stations named) at its start, middle and end, measures how each one
// frames its subject, and lays them out as one contact sheet per station in scripts/storyboard/out/
// (<station>.jpg, and storyboard.json with the numbers). For judging the camera work by looking at
// it, shot by shot, as an editor looks at rushes.
//
// Drives the tour through its storyboard hook (src/missions/apollo11/storyboardHook.ts, dev server
// only): seeks to a place, lets a frame render, reads what the camera did.

import { chromium, type Page } from '@playwright/test'
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import { APOLLO11_STATIONS } from '../src/missions/apollo11/apollo11Stations'
import type { StoryboardFrame } from '../src/missions/apollo11/storyboardHook'
import { boot, wait } from './supercut/stage'

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const OUT = path.join(APP, 'scripts/storyboard/out')
const VIEWPORT = { width: 1280, height: 720 }
// How finely the tour is sampled to find its cuts (s of tour time).
const STEP = 0.5
// Frames on the sheet for each shot (STORYBOARD_MOMENTS=8 npm run storyboard launch: a closer look at
// the moves within the shots).
const MOMENTS = Math.max(2, Number(process.env.STORYBOARD_MOMENTS ?? 3))

interface Measured extends StoryboardFrame {
  // Where the subject's middle is in the picture (-1..1 across and up, ignoring the lens shift that
  // keeps it clear of the side panel) and its share of the picture's height.
  screen: [number, number] | null
  share: number
  distanceM: number
}

interface Shot {
  key: string
  stationId: string
  from: number
  to: number
  frames: { measured: Measured; image: string }[]
}

const sub = (a: ArrayLike<number>, b: ArrayLike<number>) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const dot = (a: number[], b: ArrayLike<number>) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: number[], b: ArrayLike<number>) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (v: number[]) => v.map((x) => x / (Math.hypot(...v) || 1))

function measure(frame: StoryboardFrame): Measured {
  const forward = unit(sub(frame.lookKm, frame.eyeKm))
  const right = unit(cross(forward, frame.up))
  const up = cross(right, forward)
  const toSubject = sub(frame.aimKm, frame.eyeKm)
  const depth = dot(forward, toSubject)
  const tan = Math.tan(frame.fov / 2)
  const aspect = VIEWPORT.width / VIEWPORT.height
  const distanceM = Math.hypot(...toSubject) * 1000
  const screen: [number, number] | null = depth > 0 ? [dot(right, toSubject) / depth / tan / aspect, dot(up, toSubject) / depth / tan] : null
  return { ...frame, screen, share: frame.sizeM / Math.max(0.01, distanceM * 2 * tan), distanceM }
}

async function settle(page: Page): Promise<void> {
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve)))))
}

async function frameAt(page: Page, position: number): Promise<StoryboardFrame | null> {
  await page.evaluate((p) => globalThis.__apollo11Storyboard!.seek(p), position)
  await settle(page)
  return page.evaluate(() => globalThis.__apollo11Storyboard!.frame())
}

// The tour's shots, as runs of one shot key.
async function findShots(page: Page, stations: string[]): Promise<Shot[]> {
  const starts = await page.evaluate(() => globalThis.__apollo11Storyboard!.stationStarts)
  const positions = APOLLO11_STATIONS.flatMap((station, i) => {
    if (stations.length && !stations.includes(station.id)) return []
    return Array.from({ length: Math.floor(station.seconds / STEP) }, (_, k) => starts[i] + k * STEP)
  })
  const shots: Shot[] = []
  for (const position of positions) {
    const frame = await frameAt(page, position)
    if (!frame) continue
    const last = shots.at(-1)
    if (last?.key === frame.shotKey && last.stationId === frame.stationId) last.to = position
    else shots.push({ key: frame.shotKey, stationId: frame.stationId, from: position, to: position, frames: [] })
  }
  return shots
}

async function shoot(page: Page, shots: Shot[]): Promise<void> {
  for (const [index, shot] of shots.entries()) {
    const span = shot.to - shot.from
    const moments = span < 1 ? [shot.from] : Array.from({ length: MOMENTS }, (_, i) => (i === 0 ? shot.from + 0.1 : shot.from + (span * i) / (MOMENTS - 1)))
    for (const [i, position] of moments.entries()) {
      const frame = await frameAt(page, position)
      if (!frame) continue
      await wait(150)
      const image = `${shot.stationId}-${String(index).padStart(3, '0')}-${i}.jpg`
      await page.screenshot({ path: path.join(OUT, 'frames', image), type: 'jpeg', quality: 70 })
      shot.frames.push({ measured: measure(frame), image })
    }
    process.stdout.write(`\r  ${index + 1}/${shots.length} shots`)
  }
  process.stdout.write('\n')
}

const formatGet = (get: number) => {
  const s = Math.floor(get)
  return `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}
const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;')

function describe({ measured }: Shot['frames'][number]): string {
  const where = measured.screen ? `x ${measured.screen[0].toFixed(2)} y ${measured.screen[1].toFixed(2)}` : 'behind the camera'
  return `GET ${formatGet(measured.get)} · ${where} · ${(measured.share * 100).toFixed(0)}% high · ${measured.distanceM.toFixed(0)} m`
}

function sheet(stationId: string, shots: Shot[]): string {
  const rows = shots.map((shot, n) => {
    const spec = escape(JSON.stringify(shot.frames[0]?.measured.spec ?? {}))
    const cells = shot.frames.map((f) => `<figure><img src="frames/${f.image}"><figcaption>${escape(describe(f))}</figcaption></figure>`).join('')
    return `<section><h2>${n + 1}. ${escape(shot.key)} · ${(shot.to - shot.from + STEP).toFixed(1)} s · ${escape(shot.frames[0]?.measured.subject ?? '')}</h2><p>${spec}</p><div>${cells}</div></section>`
  })
  const style = 'body{background:#111;color:#ddd;font:13px system-ui;margin:12px;width:1300px}h1{font-size:20px}h2{font-size:14px;margin:14px 0 2px}p{margin:0 0 4px;color:#999;font:11px monospace}div{display:flex;gap:6px}figure{margin:0;width:420px}img{width:420px;display:block}figcaption{font:11px monospace;color:#aaa}'
  return `<!doctype html><meta charset="utf-8"><style>${style}</style><h1>${stationId}</h1>${rows.join('')}`
}

async function main(): Promise<void> {
  const stations = process.argv.slice(2)
  mkdirSync(path.join(OUT, 'frames'), { recursive: true })
  const server = await createServer({ root: APP, logLevel: 'error', server: { port: 0 } })
  await server.listen()
  const base = server.resolvedUrls!.local[0].replace(/\/$/, '')
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-webgpu'] })
  try {
    const page = await (await browser.newContext({ viewport: VIEWPORT, locale: 'de-DE' })).newPage()
    // The app's warnings and errors (a shader that does not compile, a file that does not load).
    page.on('console', (message) => {
      if (message.type() === 'warning' || message.type() === 'error') console.log(`  [${message.type()}] ${message.text().slice(0, 600)}`)
    })
    await boot(page, base)
    await page.goto(`${base}/?tour=off&lang=de#tour/apollo11/earthOrbit`)
    await page.waitForFunction(() => globalThis.__apollo11Storyboard?.frame(), null, { timeout: 120_000 })
    const shots = await findShots(page, stations)
    console.log(`  ${shots.length} shots`)
    await shoot(page, shots)
    writeFileSync(path.join(OUT, 'storyboard.json'), JSON.stringify(shots, null, 1))
    for (const stationId of [...new Set(shots.map((s) => s.stationId))]) {
      const file = path.join(OUT, `${stationId}.html`)
      writeFileSync(file, sheet(stationId, shots.filter((s) => s.stationId === stationId)))
      await page.goto(`file://${file}`)
      await page.screenshot({ path: path.join(OUT, `${stationId}.jpg`), type: 'jpeg', quality: 75, fullPage: true })
    }
  } finally {
    await browser.close()
    await server.close()
  }
}

await main()
