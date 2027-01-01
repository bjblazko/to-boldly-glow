import { expect, test } from '@playwright/test'
import { openApp } from './support/appBoot'
import { goTo, openLesson, exitLesson } from './support/hud'

test("entering and leaving a lesson toggles app-mode state and swaps the bar's explore group for the lesson's", async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))

  await openApp(page)

  await expect(page.locator('body')).not.toHaveAttribute('data-app-mode', 'learn')
  await expect(page.locator('#search-btn')).toBeVisible()

  await openLesson(page, 'seasons')

  await expect(page.locator('body')).toHaveAttribute('data-app-mode', 'learn')
  await expect(page.locator('body')).toHaveAttribute('data-lesson-id', 'seasons')
  // The bar shows the lesson's group (chapters, Reset view, View) and Leave instead of exploring's -
  // see hud.css's body[data-context] rules.
  await expect(page.locator('body')).toHaveAttribute('data-context', 'lesson')
  await expect(page.locator('#search-btn')).toBeHidden()
  await expect(page.locator('#lesson-chapter-btn')).toBeVisible()
  await expect(page.locator('#lesson-view-reset')).toBeVisible()
  await expect(page.locator('#leave-label')).toHaveText('Leave')

  await exitLesson(page)

  await expect(page.locator('body')).not.toHaveAttribute('data-app-mode', 'learn')
  await expect(page.locator('#search-btn')).toBeVisible()
  await expect(page.locator('#lesson-chapter-btn')).toBeHidden()
  await expect(page.locator('#leave-btn')).toBeHidden()

  expect(errors).toEqual([])
})

test("the bar's View button opens and closes the View panel in a lesson", async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))

  await openApp(page)

  await openLesson(page, 'seasons')
  await expect(page.locator('body')).toHaveAttribute('data-app-mode', 'learn')

  const displayButton = page.locator('.hud-bar-group[data-for="lesson"] [data-panel="view"]')
  const displayPanel = page.locator('.hud-sheet-panel[data-panel="view"]')

  await displayButton.click()
  await expect(displayButton).toHaveClass(/is-active/)
  await expect(displayPanel).toHaveClass(/is-active/)
  await expect(displayPanel).toBeVisible()

  await displayButton.click()
  await expect(displayButton).not.toHaveClass(/is-active/)
  await expect(displayPanel).not.toHaveClass(/is-active/)

  expect(errors).toEqual([])
})

test('chapter navigation updates lesson-panel state, including the kind change at the orbit/staged boundary', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))

  await openApp(page)

  await openLesson(page, 'seasons')
  await expect(page.locator('#lesson-panel')).toHaveAttribute('data-chapter-id', 'orbit')
  await expect(page.locator('#lesson-panel')).toHaveAttribute('data-chapter-kind', 'orbit')
  await expect(page.locator('#lesson-prev-chapter')).toBeDisabled()

  // Step to the orbit/staged boundary (the single orbit chapter's only Next) and confirm the kind
  // flips (a hard camera cut, not an animated one - see LessonSession.goToChapter).
  await page.locator('#lesson-next-chapter').click()
  await expect(page.locator('#lesson-panel')).toHaveAttribute('data-chapter-id', 'intro')
  await expect(page.locator('#lesson-panel')).toHaveAttribute('data-chapter-kind', 'staged')

  await page.locator('#lesson-prev-chapter').click()
  await expect(page.locator('#lesson-panel')).toHaveAttribute('data-chapter-id', 'orbit')
  await expect(page.locator('#lesson-panel')).toHaveAttribute('data-chapter-kind', 'orbit')

  expect(errors).toEqual([])
})

test('orbit paths still render (via the shared, now dash-capable line pipeline) with zero pageerrors', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))

  await openApp(page)

  // Orbit paths are off by default in Explore; exercise the toggle on/off to force the (now two-vertex-buffer,
  // dash-uniform-carrying) line pipeline to rebind and redraw in both states, catching any
  // LINE_UNIFORM_FLOAT_COUNT/vertex-layout mismatch introduced by generalizing the pipeline beyond
  // its original orbit-paths-only shape.
  await page.locator('.hud-dock-btn[data-panel="view"]:visible').click()
  const orbitPathsToggle = page.locator('#orbit-paths-toggle')

  await orbitPathsToggle.check()
  await expect(page.locator('#scene')).toHaveAttribute('data-orbit-paths', 'true')
  await page.waitForTimeout(200)

  await orbitPathsToggle.uncheck()
  await expect(page.locator('#scene')).toHaveAttribute('data-orbit-paths', 'false')
  await page.waitForTimeout(200)

  expect(errors).toEqual([])
})

test('lens flares are force-hidden on learn-mode entry and restored to their prior state on exit', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))

  await openApp(page)

  // Turn flares OFF (a user preference; they default to on): learn mode must leave them off on
  // exit, not flip them back on.
  await page.locator('#settings-btn').click()
  await page.locator('#settings-tab-video').click()
  await page.locator('#flares-toggle').uncheck()
  await page.locator('#settings-btn').click()
  await openLesson(page, 'seasons')
  await expect(page.locator('body')).toHaveAttribute('data-app-mode', 'learn')
  await expect(page.locator('#scene')).toHaveAttribute('data-flares', 'false')

  await exitLesson(page)
  await expect(page.locator('body')).not.toHaveAttribute('data-app-mode', 'learn')
  await expect(page.locator('#scene')).toHaveAttribute('data-flares', 'false')

  // Now turn flares ON: entering learn mode must force them off, and exiting must restore ON - not
  // leave them off, which would silently mutate the user's own explore-mode preference.
  await page.locator('#settings-btn').click()
  await page.locator('#settings-tab-video').click()
  await page.locator('#flares-toggle').check()
  await expect(page.locator('#scene')).toHaveAttribute('data-flares', 'true')
  await page.locator('#settings-btn').click()

  await openLesson(page, 'seasons')
  await expect(page.locator('#scene')).toHaveAttribute('data-flares', 'false')

  await exitLesson(page)
  await expect(page.locator('#scene')).toHaveAttribute('data-flares', 'true')

  expect(errors).toEqual([])
})

// Earth's clouds would cover the seasons lesson's hemisphere tint and markers: a lesson clears them
// like the other explore-mode extras, and gives the user's own setting back afterward.
test("Earth's clouds are hidden during a lesson and come back afterward", async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await openApp(page)
  await expect(page.locator('#scene')).toHaveAttribute('data-clouds', 'true')

  await openLesson(page, 'seasons')
  await expect(page.locator('#scene')).toHaveAttribute('data-clouds', 'false')
  await exitLesson(page)
  await expect(page.locator('#scene')).toHaveAttribute('data-clouds', 'true')

  // Switched off by the user, they stay off after a lesson.
  await page.locator('.hud-dock-btn[data-panel="view"]:visible').click()
  await page.locator('#clouds-toggle').uncheck()
  await page.locator('.hud-dock-btn[data-panel="view"]:visible').click()
  await openLesson(page, 'seasons')
  await exitLesson(page)
  await expect(page.locator('#scene')).toHaveAttribute('data-clouds', 'false')
  expect(errors).toEqual([])
})

test('searching for a body in a lesson leaves the lesson and flies there', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await openApp(page)
  await openLesson(page, 'seasons')
  await page.keyboard.press('Control+k')
  await page.locator('#palette-input').fill('Mars')
  await page.locator('#palette-input').press('Enter')
  await expect(page.locator('body')).toHaveAttribute('data-context', 'explore')
  await expect(page.locator('#scene')).toHaveAttribute('data-following-id', 'mars')
  expect(errors).toEqual([])
})

test('globe overlays and both location markers render without WebGPU errors across the orbit-to-staged transition', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))

  await openApp(page)

  await openLesson(page, 'seasons')
  await page.waitForTimeout(1500) // let the orbit chapter's continuous revolution get going

  // Location A/B are staged-chapter-only - hidden during the orbit chapter.
  await expect(page.locator('#lesson-panel')).toHaveAttribute('data-chapter-id', 'orbit')
  await expect(page.locator('#location-a-label')).toBeHidden()
  await expect(page.locator('#location-b-label')).toBeHidden()
  await expect(page.locator('#axis-tilt-label')).toBeVisible()

  await page.locator('#lesson-next-chapter').click() // orbit -> intro (the only orbit/staged boundary now)
  await expect(page.locator('#lesson-panel')).toHaveAttribute('data-chapter-id', 'intro')
  await page.waitForTimeout(1500) // let the tilt tween settle

  await expect(page.locator('#location-a-label')).toBeVisible()
  await expect(page.locator('#location-b-label')).toBeVisible()

  await page.locator('#lesson-next-chapter').click() // intro -> march-equinox
  await page.locator('#lesson-next-chapter').click() // march-equinox -> june-solstice's tilt tween begins
  await expect(page.locator('#lesson-panel')).toHaveAttribute('data-chapter-id', 'june-solstice')
  await page.waitForTimeout(1500) // let the tween settle

  await expect(page.locator('#location-a-label')).toBeVisible()
  await expect(page.locator('#location-b-label')).toBeVisible()
  // June solstice: the north end of the axis leans its full 23.4 degrees toward the Sun.
  await expect(page.locator('#axis-tilt-label')).toHaveText('23.4° toward the Sun')

  await page.locator('#lesson-next-chapter').click() // june-solstice -> september-equinox
  await page.waitForTimeout(1500)
  // The tilt is still 23.4 degrees, but none of it points at the Sun.
  await expect(page.locator('#axis-tilt-label')).toHaveText('0.0° (tilt points sideways)')

  await page.locator('#lesson-next-chapter').click() // september-equinox -> december-solstice
  await page.waitForTimeout(1500)
  await expect(page.locator('#axis-tilt-label')).toHaveText('23.4° away from the Sun')
  expect(errors).toEqual([])
})

// Upright screens keep the panel above the bar, where it can be dragged aside.
test.describe('stacked panel', () => {
  test.use({ viewport: { width: 820, height: 1000 } })

  test('the lesson panel can be dragged by its grip handle, clamped to the viewport, and stays put across chapter navigation', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))

    await openApp(page)

    await openLesson(page, 'seasons')

    const panel = page.locator('#lesson-panel')
    const grip = page.locator('#lesson-panel-grip')
    const beforeBox = await panel.boundingBox()
    if (!beforeBox) throw new Error('lesson panel has no bounding box')

    // Drag the grip a good distance up and to the left - the panel starts anchored near the bottom
    // center, so this should land it clearly away from its starting position (not clamped there).
    const gripBox = await grip.boundingBox()
    if (!gripBox) throw new Error('lesson panel grip has no bounding box')
    await page.mouse.move(gripBox.x + gripBox.width / 2, gripBox.y + gripBox.height / 2)
    await page.mouse.down()
    await page.mouse.move(60, 60, { steps: 10 })
    await page.mouse.up()

    const afterDragBox = await panel.boundingBox()
    if (!afterDragBox) throw new Error('lesson panel has no bounding box after drag')
    expect(afterDragBox.x).toBeLessThan(beforeBox.x)
    expect(afterDragBox.y).toBeLessThan(beforeBox.y)
    // Clamped to the viewport, not dragged off the top-left edge.
    expect(afterDragBox.x).toBeGreaterThanOrEqual(0)
    expect(afterDragBox.y).toBeGreaterThanOrEqual(0)

    // The dragged position must persist across chapter navigation, not reset.
    await page.locator('#lesson-next-chapter').click()
    const afterNavBox = await panel.boundingBox()
    if (!afterNavBox) throw new Error('lesson panel has no bounding box after navigation')
    expect(Math.round(afterNavBox.x)).toBe(Math.round(afterDragBox.x))
    expect(Math.round(afterNavBox.y)).toBe(Math.round(afterDragBox.y))

    expect(errors).toEqual([])
  })
})

// Wide landscape screens: the panel is a column on the right that stands on the bar - one "L".
test('on a wide screen the lesson panel is a column standing on the bar, their right edges in line', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await openApp(page)
  await openLesson(page, 'seasons')
  const panel = (await page.locator('#lesson-panel').boundingBox())!
  const bar = (await page.locator('#hud-bar').boundingBox())!
  expect(panel.width).toBeCloseTo(380, 0)
  expect(panel.x + panel.width).toBeCloseTo(bar.x + bar.width, 0)
  expect(panel.y + panel.height).toBeCloseTo(bar.y, 0)
  await expect(page.locator('#lesson-panel-grip')).toBeHidden()
})

test('a lesson opened while following a body lets go of it, so it cannot drag the lesson camera away, and follows it again afterwards', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))

  await openApp(page)

  await goTo(page, 'Mars')
  await expect(page.locator('#scene')).toHaveAttribute('data-following-id', 'mars')

  await openLesson(page, 'seasons')
  await expect(page.locator('body')).toHaveAttribute('data-app-mode', 'learn')
  await expect(page.locator('#scene')).not.toHaveAttribute('data-following-id')

  await exitLesson(page)
  await expect(page.locator('#follow-indicator')).toBeVisible()
  await expect(page.locator('#scene')).toHaveAttribute('data-following-id', 'mars')

  expect(errors).toEqual([])
})

test('each lesson says what is and is not to scale', async ({ page }) => {
  await openApp(page)

  await openLesson(page, 'seasons')
  await expect(page.locator('#lesson-note')).toBeVisible()
  await expect(page.locator('#lesson-note')).toContainText('All angles shown are true')
  await exitLesson(page)

  await openLesson(page, 'planetSizes')
  await expect(page.locator('#lesson-note')).toContainText('Sizes are to scale')
})

test('the planets lesson lines its planets up out from the Sun, or by what Sort picks', async ({ page }) => {
  await openApp(page)
  await openLesson(page, 'planetSizes')
  const firstPlanet = page.locator('#lesson-chapter-list li:nth-child(2) button')
  await expect(firstPlanet).toHaveText('Mercury')
  await expect(page.locator('#body-labels [data-body-id="jupiter"] .body-label-note')).toHaveText('778.6 million km')

  await page.locator('#lesson-next-chapter').click()
  await page.locator('#lesson-sort-btn').click()
  await page.locator('#lesson-sort-list [data-sorting-id="size"]').click()
  await expect(page.locator('#lesson-sort-menu')).toBeHidden()
  // Still on Mercury, now the smallest and so the last planet.
  await expect(page.locator('#lesson-panel')).toHaveAttribute('data-chapter-id', 'mercury')
  await expect(page.locator('#lesson-chapter-count')).toHaveText('9 / 9')
  await expect(firstPlanet).toHaveText('Jupiter')
  await expect(page.locator('#body-labels [data-body-id="jupiter"] .body-label-note')).toHaveText('139,822 km')

  // Other lessons have no orders to pick.
  await exitLesson(page)
  await openLesson(page, 'seasons')
  await expect(page.locator('#lesson-sort-btn')).toBeHidden()
})

test('the seasons lesson keeps working when the explore view is at Realistic scale', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))

  await openApp(page)
  await page.locator('.hud-dock-btn[data-panel="view"]:visible').click()
  await page.locator('#scale-mode-realistic-btn').click()
  await expect(page.locator('#scene')).toHaveAttribute('data-scale-mode', 'realistic')
  await page.locator('.hud-dock-btn[data-panel="view"]:visible').click()

  await openLesson(page, 'seasons')
  await page.locator('#lesson-next-chapter').click() // orbit -> intro (staged)
  await page.waitForTimeout(1500)
  await expect(page.locator('#axis-tilt-label')).toHaveText('23.4° toward the Sun')
  await expect(page.locator('#location-a-label')).toBeVisible()
  await expect(page.locator('#location-b-label')).toBeVisible()
  expect(errors).toEqual([])
})
