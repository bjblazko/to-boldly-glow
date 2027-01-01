import { expect, test } from '@playwright/test'
import { openApp } from './support/appBoot'
import { openLesson } from './support/hud'

// Each tour on board: at some of its stops, what is framed there.
const TOURS = {
  eagleCabin: { windowScale: ['Landing scale'], abort: ['Abort', 'Abort and separate'], breakers: ['Circuit breakers', 'The broken one'] },
  columbiaCabin: { water: ['Hot', 'Cold', 'Spout'], toilet: ['Urine into space', 'Waste', 'Vent'] },
}

for (const [lesson, stops] of Object.entries(TOURS)) {
  test(`the tour on board (${lesson}) frames what it tells about`, async ({ page }) => {
    await openApp(page)
    await openLesson(page, lesson)
    const frames = page.locator('.cabin-frame:visible')
    await expect(page.locator('#lesson-panel')).toHaveAttribute('data-chapter-id', 'welcome')
    await expect(frames).toHaveCount(0)
    for (const [stop, names] of Object.entries(stops)) {
      while ((await page.locator('#lesson-panel').getAttribute('data-chapter-id')) !== stop) await page.locator('#lesson-next-chapter').click()
      await expect(frames).toHaveText(names)
    }
  })
}
