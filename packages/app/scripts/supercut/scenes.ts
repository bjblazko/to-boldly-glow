import type { Page } from '@playwright/test'
import { APOLLO11_STATIONS } from '../../src/missions/apollo11/apollo11Stations'
import '../../src/missions/apollo11/storyboardHook'
import { boot, drag, followBody, glide, lessonSceneOnly, realisticScale, sceneOnly, setSwitch, sunBehindTarget, timeRate, tourSceneOnly, wait, zoom } from './stage'

// One shot of the film: set up off camera (`prepare`), then filmed for `bars` bars of the music
// while `act` runs.
export interface Scene {
  caption: string
  bars: number
  // Above the scene instead of at its foot, clear of a lesson's dock or the tour's subtitles.
  captionOnTop?: boolean
  prepare(page: Page, base: string): Promise<void>
  act(page: Page, seconds: number): Promise<void>
}

// The followed body with the Sun turned right behind it, the camera then turned `offset` pixels
// around (0: the body eclipses the Sun) and zoomed by `notches`, the clock at a rate preset if
// given; with labels and orbits if asked, at true scale if asked, the interface hidden.
async function sunlit(
  page: Page,
  base: string,
  body: string,
  { offset, notches = 0, rate, labels = false, realistic = false }: { offset: [number, number]; notches?: number; rate?: number; labels?: boolean; realistic?: boolean },
): Promise<void> {
  await boot(page, base)
  if (realistic) await realisticScale(page)
  await setSwitch(page, '#body-labels-toggle', true)
  if (labels) await setSwitch(page, '#orbit-paths-toggle', true)
  await followBody(page, body)
  await sunBehindTarget(page)
  await drag(page, offset)
  if (notches) await zoom(page, notches)
  if (!labels) await setSwitch(page, '#body-labels-toggle', false)
  if (rate !== undefined) await timeRate(page, rate)
  await sceneOnly(page)
  await wait(800)
}

// The narrow portrait frame: a push-in there would fill it with the planet.
function portrait(page: Page): boolean {
  const { width, height } = page.viewportSize()!
  return height > width
}

// A lesson at a chapter, once its camera has framed the first shot (only then may it be turned),
// with the interface hidden; its buttons are pressed from the page then.
async function lesson(page: Page, base: string, id: string, chapter: string): Promise<void> {
  await boot(page, base)
  await page.goto(`${base}/?tour=off&lang=en#lesson/${id}/${chapter}`)
  await page.locator(`#lesson-panel[data-chapter-id="${chapter}"]`).waitFor({ timeout: 60_000 })
  await wait(6000)
  await lessonSceneOnly(page)
}

// The Apollo 11 tour held at `seconds` into a station (its storyboard hook, dev server only), the
// interface hidden; `play` lets it run.
async function apollo(page: Page, base: string, station: string, seconds: number): Promise<void> {
  await boot(page, base)
  await page.goto(`${base}/?tour=off&lang=en#tour/apollo11/${station}`)
  await page.waitForFunction(() => globalThis.__apollo11Storyboard?.frame(), null, { timeout: 60_000 })
  await tourSceneOnly(page)
  const index = APOLLO11_STATIONS.findIndex(({ id }) => id === station)
  await page.evaluate(([index, seconds]) => {
    const board = globalThis.__apollo11Storyboard!
    board.seek(board.stationStarts[index] + seconds)
  }, [index, seconds] as const)
  await wait(2500)
}

const press = (page: Page, selector: string) => page.evaluate((selector) => document.querySelector<HTMLElement>(selector)!.click(), selector)
const play = (page: Page) => press(page, '#mission-play')

export const SCENES: Scene[] = [
  {
    // What the app opens with: the logo over the planets on their way.
    caption: '',
    bars: 3,
    prepare: async (page, base) => {
      await page.goto(`${base}/?lang=en`)
      await page.locator('#start-screen:not([hidden])').waitFor({ timeout: 60_000 })
      await page.addStyleTag({ content: '.hud-beta-note { display: none !important; }' })
      await wait(3000)
    },
    act: async () => {},
  },
  {
    // From Earth's day side round to its night side, the Sun rising behind it - at true scale; in
    // the narrow portrait frame at Compact scale, where Earth stays in the middle of it.
    caption: 'Where everything is today, true to scale',
    bars: 3,
    prepare: (page, base) =>
      portrait(page)
        ? sunlit(page, base, 'Earth', { offset: [-560, 70], notches: -3, rate: 2, labels: true })
        : sunlit(page, base, 'Earth', { offset: [-560, 70], notches: -1, rate: 2, labels: true, realistic: true }),
    act: (page, seconds) => glide(page, [420, 0], seconds * 1000 - 400),
  },
  {
    caption: 'Every world on its real orbit',
    bars: 2,
    prepare: (page, base) => sunlit(page, base, 'Saturn', { offset: [480, -110] }),
    act: (page, seconds) => glide(page, [-140, -30], seconds * 1000 - 400, portrait(page) ? 0 : -100),
  },
  {
    // The planets side by side, seen from beside the Sun, lining up anew by size.
    caption: 'Lessons that show how it works',
    bars: 3,
    prepare: async (page, base) => {
      await lesson(page, base, 'planetSizes', 'lineup')
      await drag(page, [-60, -50])
      await wait(800)
    },
    act: async (page, seconds) => {
      const move = glide(page, [-60, -10], seconds * 1000 - 400, -150)
      await wait(1800)
      await press(page, '#lesson-sort-btn')
      await press(page, '#lesson-sort-list [data-sorting-id="size"]')
      await move
    },
  },
  {
    // Past the tower in the first seconds of the climb.
    caption: 'New: Apollo 11, as a tour and as a film',
    bars: 3,
    prepare: (page, base) => apollo(page, base, 'launch', 75),
    act: play,
  },
  { caption: 'In real time, on the documented path', bars: 2, prepare: (page, base) => apollo(page, base, 'ascent', 12), act: play },
  { caption: 'Down to the Sea of Tranquility', bars: 2, prepare: (page, base) => apollo(page, base, 'landing', 241), act: play },
  { caption: 'One small step', bars: 2, prepare: (page, base) => apollo(page, base, 'flag', 61), act: play },
  {
    // On board Eagle, from one framed control to the next.
    caption: 'New: every control on board, explained',
    bars: 3,
    prepare: (page, base) => lesson(page, base, 'eagleCabin', 'attitudeBall'),
    act: async (page) => {
      await wait(1900)
      await press(page, '#lesson-next-chapter')
    },
  },
  {
    // Voyager 2 past Neptune.
    caption: 'With Voyager, past the last of the planets',
    bars: 3,
    prepare: async (page, base) => {
      await boot(page, base)
      await page.goto(`${base}/?tour=off&lang=en#tour/voyager2/neptune`)
      await page.locator('#mission-card:visible').waitFor({ timeout: 60_000 })
      await tourSceneOnly(page)
      await wait(2500)
    },
    act: async () => {},
  },
]
