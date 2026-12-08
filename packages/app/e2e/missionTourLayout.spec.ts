import { expect, test } from '@playwright/test'
import { openApp } from './support/appBoot'

// Wide landscape screens: a mission tour's card is the same column standing on the bar as a
// lesson's panel - one "L", the bar's top edge ending where the column begins.
test('on a wide screen a mission tour’s card is a column 380px wide standing on the bar', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await openApp(page)
  await page.locator('#start-btn').click()
  await page.locator('.hud-lesson-card[data-tour-id="voyager2"]').click()
  const card = page.locator('#mission-tour .hud-mission-card')
  await expect(card).toBeVisible()
  const column = (await card.boundingBox())!
  const bar = (await page.locator('#hud-bar').boundingBox())!
  expect(column.width).toBeCloseTo(380, 0)
  expect(column.x + column.width).toBeCloseTo(bar.x + bar.width, 0)
  expect(column.y + column.height).toBeCloseTo(bar.y, 0)
})

// Over the timeline every station's name stands above its dot - what happens where, not only when.
test('pointing at a mission tour’s timeline shows every station’s name above its dot', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await openApp(page)
  await page.locator('#start-btn').click()
  await page.locator('.hud-lesson-card[data-tour-id="voyager2"]').click()
  const names = page.locator('#mission-timeline .hud-mission-stop-title')
  await expect(names.first()).toBeHidden()
  const stops = page.locator('#mission-timeline .hud-mission-stop')
  await stops.nth(1).hover()
  const count = await stops.count()
  expect(count).toBeGreaterThan(2)
  for (let i = 0; i < count; i++) await expect(names.nth(i)).toBeVisible()
  // Each name above its own dot (slanted up from it: its tag's lower corner swings some 15 px left).
  for (const i of [0, count - 1]) {
    const name = (await names.nth(i).boundingBox())!
    const dot = (await stops.nth(i).boundingBox())!
    expect(name.y + name.height).toBeLessThanOrEqual(dot.y + 2)
    expect(Math.abs(name.x - (dot.x + dot.width / 2))).toBeLessThan(20)
  }
})
