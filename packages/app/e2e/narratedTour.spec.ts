import { expect, test } from '@playwright/test'
import { openApp, waitForFirstFrame } from './support/appBoot'
import { startGrandTour } from './support/hud'

test('the app opens with the start screen; its button begins the narrated tour at the Sun; subtitles start off', async ({ page }) => {
  const clips: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('/narration/')) clips.push(new URL(request.url()).pathname)
  })
  await page.goto('/')
  await waitForFirstFrame(page)
  const start = page.locator('#start-screen')
  await expect(start).toBeVisible()
  await expect(page.locator('#hud-bar')).toBeHidden()
  await expect(start.locator('#start-language').getByRole('button')).toHaveText(['English', 'Deutsch'])
  await expect(start.locator('#start-voice').getByRole('button')).toHaveText(['Lyra', 'Orion'])

  await start.locator('#start-grand').click()
  await expect(start).toBeHidden()
  await expect(page.locator('body')).toHaveAttribute('data-context', 'tour')
  await expect(page.locator('#narration-bar')).not.toHaveAttribute('hidden')
  await expect(page.locator('#narration-subtitle')).toBeHidden()
  await expect(page.locator('#narration-subtitle')).toContainText('Welcome aboard')
  // Opus where the browser plays it (Chromium does), MP3 otherwise.
  await expect.poll(() => clips).toContain('/narration/lyra/en/tours/grand/sun-approach.webm')

  // Any manual camera input hands control back and silences the narrator.
  await page.locator('#scene').click({ position: { x: 40, y: 300 } })
  await expect(page.locator('body')).toHaveAttribute('data-context', 'explore')
  await expect(page.locator('#narration-bar')).toBeHidden()
})

test('the start screen opens every time, the menu from it and from the bar', async ({ page }) => {
  await page.goto('/')
  await waitForFirstFrame(page)
  await page.reload()
  await waitForFirstFrame(page)
  const [start, menu] = [page.locator('#start-screen'), page.locator('#main-menu')]
  await expect(start).toBeVisible()
  // The menu takes its place, and put away without a choice leads back to it.
  await page.locator('#start-everything').click()
  await expect(menu).toBeVisible()
  await expect(start).toBeHidden()
  await page.keyboard.press('Escape')
  await expect(start).toBeVisible()
  await page.locator('#start-explore').click()
  await expect(start).toBeHidden()
  await page.locator('#start-btn').click()
  await expect(menu).toBeVisible()
  await expect(page.locator('#start-btn')).toHaveAttribute('aria-expanded', 'true')
  await page.locator('#menu-to-start').click()
  await expect(start).toBeVisible()
})

test("Apollo 11 on the start screen shows its three ways side by side", async ({ page }) => {
  await page.goto('/')
  await waitForFirstFrame(page)
  await page.locator('#start-apollo').click()
  const apollo = page.locator('[data-theme="apollo"]')
  await expect(apollo).toBeInViewport()
  await expect(apollo.locator('.hud-way-label')).toHaveText(['Guided tour', 'Film', 'Lesson'])
  await expect(apollo.locator('.hud-model')).toHaveCount(6)
  await expect(page.locator('[data-theme]')).toHaveCount(1)
  await page.locator('#menu-everything').click()
  await expect(page.locator('[data-theme]')).toHaveCount(4)
  await expect(page.locator('#menu-everything')).toBeHidden()
})

test('a lesson picked over the start screen ends it, and leads back to exploring', async ({ page }) => {
  await page.goto('/')
  await waitForFirstFrame(page)
  await page.locator('#start-everything').click()
  await page.locator('#main-menu [data-lesson-id="seasons"]').click()
  await expect(page.locator('body')).toHaveAttribute('data-lesson-id', 'seasons')
  await expect(page.locator('body')).not.toHaveAttribute('data-opening')
  await page.locator('#leave-btn').click()
  await expect(page.locator('#start-screen')).toBeHidden()
  await expect(page.locator('#scene')).toHaveAttribute('data-following-id', 'earth')
})

test('the narrator speaks German in German', async ({ page }) => {
  await page.goto('/?lang=de')
  await waitForFirstFrame(page)
  await page.locator('#start-grand').click()
  await expect(page.locator('#narration-subtitle')).toContainText('Willkommen an Bord')
})

test('left alone, the start screen stays and nothing flies: a tour waits for a click', async ({ page }) => {
  await page.goto('/')
  await waitForFirstFrame(page)
  await page.waitForTimeout(5_000)
  await expect(page.locator('#start-screen')).toBeVisible()
  await expect(page.locator('body')).toHaveAttribute('data-context', 'explore')
})

test('the menu closes with its close button, with Escape and with a press outside it', async ({ page }) => {
  await openApp(page)
  const start = page.locator('#main-menu')
  await page.locator('#start-btn').click()
  await page.locator('#menu-close').click()
  await expect(start).toBeHidden()
  await expect(page.locator('#start-btn')).toBeFocused()

  await page.locator('#start-btn').click()
  await page.keyboard.press('Escape')
  await expect(start).toBeHidden()

  await page.locator('#start-btn').click()
  await page.locator('#scene').click({ position: { x: 20, y: 200 } })
  await expect(start).toBeHidden()
})

test('?tour=off opens no start screen', async ({ page }) => {
  await openApp(page)
  await expect(page.locator('#start-screen')).toBeHidden()
})

test('subtitles and the narrator\'s voice are switched in More\'s Audio tab, and stay so', async ({ page }) => {
  await openApp(page)
  await page.locator('#settings-btn').click()
  await page.locator('#settings-tab-audio').click()
  await expect(page.locator('#settings-audio')).toBeVisible()
  await expect(page.locator('#settings-general')).toBeHidden()
  const subtitles = page.locator('#subtitles-toggle')
  const voice = page.locator('#narration-sound-toggle')
  await expect(subtitles).not.toBeChecked()
  await expect(voice).toBeChecked()
  await subtitles.click({ force: true })
  await voice.click({ force: true })
  await page.reload()
  await waitForFirstFrame(page)
  await expect(page.locator('#subtitles-toggle')).toBeChecked()
  await expect(page.locator('#narration-sound-toggle')).not.toBeChecked()
})

test('the music is off until a track is chosen, and the choice is remembered', async ({ page }) => {
  await openApp(page)
  await page.locator('#settings-btn').click()
  await page.locator('#settings-tab-audio').click()
  const tracks = page.locator('#music-switch').getByRole('button')
  await expect(tracks).toHaveText(['Off', 'Drift', 'Nova', 'Pixel'])
  await expect(tracks.first()).toHaveAttribute('aria-pressed', 'true')
  await tracks.nth(2).click()
  await page.reload()
  await waitForFirstFrame(page)
  await expect(page.locator('#music-switch button[data-music="nova"]')).toHaveAttribute('aria-pressed', 'true')
})

test('Explore on my own begins beside Earth, at true scale in real time, with orbit paths and labels', async ({ page }) => {
  await page.goto('/')
  await waitForFirstFrame(page)
  await expect(page.locator('#scene')).toHaveAttribute('data-orbit-paths', 'false')
  await page.locator('#start-explore').click()
  await expect(page.locator('#start-screen')).toBeHidden()
  await expect(page.locator('#scene')).toHaveAttribute('data-following-id', 'earth')
  await expect(page.locator('#scene')).toHaveAttribute('data-scale-mode', 'realistic')
  await expect(page.locator('#scene')).toHaveAttribute('data-orbit-paths', 'true')
  await expect(page.locator('#scene')).toHaveAttribute('data-labels-visible', 'true')
})

test('the grand tour flies without orbit paths and labels; they can be switched on, and come back after it', async ({ page }) => {
  await page.goto('/')
  await waitForFirstFrame(page)
  await page.locator('#start-explore').click()
  const scene = page.locator('#scene')
  await expect(scene).toHaveAttribute('data-orbit-paths', 'true')
  await page.locator('#start-btn').click()
  await page.locator('#main-menu [data-tour-id="grand"]').click()
  await expect(page.locator('body')).toHaveAttribute('data-context', 'tour')
  await expect(scene).toHaveAttribute('data-orbit-paths', 'false')
  await expect(scene).toHaveAttribute('data-small-body-orbits', 'false')
  await expect(scene).toHaveAttribute('data-labels-visible', 'false')
  await page.locator('#small-body-orbits-toggle').evaluate((toggle: HTMLInputElement) => toggle.click())
  await expect(scene).toHaveAttribute('data-small-body-orbits', 'true')
  await page.locator('#leave-btn').click()
  await expect(scene).toHaveAttribute('data-orbit-paths', 'true')
  await expect(scene).toHaveAttribute('data-labels-visible', 'true')
  await expect(scene).toHaveAttribute('data-small-body-orbits', 'true')
})

test('the narrator picked on the start screen speaks, and More shows the same choice', async ({ page }) => {
  const clips: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('/narration/')) clips.push(new URL(request.url()).pathname)
  })
  await page.goto('/')
  await waitForFirstFrame(page)
  await page.locator('#start-voice').getByRole('button', { name: 'Orion' }).click()
  await page.locator('#start-grand').click()
  await expect.poll(() => clips).toContain('/narration/orion/en/tours/grand/sun-approach.webm')
  await page.locator('#settings-btn').click()
  await page.locator('#settings-tab-audio').click()
  await expect(page.locator('#settings-voice').getByRole('button', { name: 'Orion' })).toHaveAttribute('aria-pressed', 'true')
})

test('a mission tour from the menu puts its controls in the bar; End tour returns to exploring', async ({ page }) => {
  await openApp(page)
  await page.locator('#start-btn').click()
  await expect(page.locator('#main-menu [data-tour-id]')).toHaveCount(5)
  await page.locator('#main-menu [data-tour-id="voyager1"]').click()
  await expect(page.locator('body')).toHaveAttribute('data-context', 'mission')
  await expect(page.locator('#mission-play')).toBeVisible()
  await expect(page.locator('#search-btn')).toBeHidden()
  await page.locator('#leave-btn').click()
  await expect(page.locator('body')).toHaveAttribute('data-context', 'explore')
  await expect(page.locator('#search-btn')).toBeVisible()
})

test('one menu at a time: the main menu closes More, and a panel closes the main menu', async ({ page }) => {
  await openApp(page)
  await page.locator('#settings-btn').click()
  await expect(page.locator('#settings-panel')).toBeVisible()
  await page.locator('#start-btn').click()
  await expect(page.locator('#settings-panel')).toBeHidden()
  await page.locator('.hud-bar [data-panel="time"]:visible').click()
  await expect(page.locator('#main-menu')).toBeHidden()
})

test('the time controls show the real time the grand tour sets, whatever they were at', async ({ page }) => {
  await openApp(page)
  // Set as by hand, the panel they are in need not be open.
  await page.locator('#time-preset-select').evaluate((select: HTMLSelectElement) => {
    select.value = '3'
    select.dispatchEvent(new Event('change'))
  })
  await page.locator('#time-play-pause').evaluate((button: HTMLButtonElement) => button.click())
  await expect(page.locator('#time-play-pause')).toHaveClass(/is-paused/)
  await startGrandTour(page)
  await expect(page.locator('#time-play-pause')).not.toHaveClass(/is-paused/)
  await expect(page.locator('#time-preset-select')).toHaveValue('0')
})
