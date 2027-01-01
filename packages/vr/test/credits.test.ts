import { readdirSync } from 'node:fs'
import { expect, test } from 'vitest'
import { credits, ENGINE, textFile } from '../src/exportCredits'

// Licenses whose text has to come along with the app.
const TEXT_DUE = /MIT|Apache|OFL|GPL|BSD/
// Its sound is packed, not the program itself.
const NOT_PACKED = ['Qwen3-TTS']

test('every license that asks for it has its text in the app', () => {
  const due = credits().filter(({ name, license }) => TEXT_DUE.test(license) && !NOT_PACKED.some((one) => name.startsWith(one)))
  expect(due.length).toBeGreaterThan(8)
  for (const { name, text } of due) expect(text === ENGINE || (text !== '' && textFile(text) !== undefined), name).toBe(true)
})

test('every text kept here is packed', () => {
  const packed = credits().map(({ text }) => text)
  for (const file of readdirSync(new URL('../licenses/', import.meta.url))) expect(packed).toContain(`licenses/${file}`)
})
