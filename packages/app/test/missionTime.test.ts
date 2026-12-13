import { describe, expect, it } from 'vitest'
import { missionClock, missionMark, missionWhen } from '../src/missions/apollo11/missionTime'

// Mission time as a reader counts it - days, hours, minutes, seconds since the launch - instead of
// NASA's hhh:mm:ss ground elapsed time (the owner, 2026-12-13: "was ist GET?").
describe('mission time, for reading', () => {
  it('as the running clock: the largest unit first, none that is still zero', () => {
    expect(missionClock(0, 'd')).toBe('0 min 00 s')
    expect(missionClock(26 * 60 + 1, 'd')).toBe('26 min 01 s')
    expect(missionClock(2 * 3600 + 44 * 60 + 5, 'd')).toBe('2 h 44 min 05 s')
    expect(missionClock(102 * 3600 + 45 * 60 + 40, 'T')).toBe('4 T 6 h 45 min 40 s')
  })

  it("as a station's moment: to the minute", () => {
    expect(missionWhen(11 * 60 + 49.3, 'd')).toBe('11 min')
    expect(missionWhen(102 * 3600 + 33 * 60, 'd')).toBe('4 d 6 h 33 min')
    expect(missionWhen(48 * 3600, 'd')).toBe('2 d 0 h 0 min')
  })

  it('as a mark on the timeline: short and unbroken - hours, then days to a tenth', () => {
    expect(missionMark(11 * 60, { day: 'd', decimal: '.' })).toBe('0\u00a0h')
    expect(missionMark(2 * 3600 + 44 * 60, { day: 'd', decimal: '.' })).toBe('2\u00a0h')
    expect(missionMark(102 * 3600 + 33 * 60, { day: 'Tg.', decimal: ',' })).toBe('4,3\u00a0Tg.')
    expect(missionMark(195 * 3600, { day: 'd', decimal: '.' })).toBe('8.1\u00a0d')
  })
})
