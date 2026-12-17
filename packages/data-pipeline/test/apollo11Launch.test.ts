import { describe, expect, it } from 'vitest'
import { ascentPitch, ascentPosition, ascentRecords, PITCH_RECORDS, THIRD_STAGE_CUTOFF } from '../src/apollo/trajectory/apollo11Launch'

const DEG = Math.PI / 180

describe("Apollo 11's climb to orbit (AS-506 postflight trajectory)", () => {
  it('stands still, then rises as the table has it: its own length after 9 s, past the tower', () => {
    expect(ascentPosition(-5)).toEqual([0, 0, 0])
    // The table: 142 m at 9 s, 59 m standing.
    expect(Math.abs(ascentPosition(9)[0] - 83)).toBeLessThan(1.5)
    expect(Math.abs(ascentPosition(14)[0] - 218)).toBeLessThan(1.5)
  })

  it('never jumps: each second on from the last, its speed changing by no more than 4 g', () => {
    const speed = (t: number) => Math.hypot(...ascentPosition(t + 0.25).map((v, k) => v - ascentPosition(t - 0.25)[k])) / 0.5
    for (let t = 1; t < THIRD_STAGE_CUTOFF - 2; t += 1) expect(Math.abs(speed(t + 1) - speed(t)), `at ${t} s`).toBeLessThan(45)
  })

  it('tips over as flown: upright past the tower, 68 degrees at staging, level with the ground below it in orbit', () => {
    expect(Math.abs(ascentPitch(12))).toBeLessThan(0.5 * DEG)
    expect(ascentPitch(160) / DEG).toBeGreaterThan(66)
    expect(ascentPitch(160) / DEG).toBeLessThan(70)
    // The second stage lofts: it points less over than the first did at its end.
    expect(ascentPitch(220)).toBeLessThan(ascentPitch(160))
    expect(ascentPitch(690) / DEG).toBeGreaterThan(105)
  })

  it('is written as places, then pitches at the same times', () => {
    const records = ascentRecords()
    const half = records.length / 2
    expect(records[half].t).toBe(records[0].t + PITCH_RECORDS)
    expect(records[half - 1].t).toBe(THIRD_STAGE_CUTOFF)
  })
})
