import { describe, expect, it } from 'vitest'
import { dskyAt } from '../src/missions/apollo11/dskyTimeline'

const T = (h: number, m: number, s = 0) => h * 3600 + m * 60 + s

describe("Eagle's DSKY in the landing", () => {
  it('shows P63, the 1202 alarm at 102:38:26, P64, the 1201 at 102:42:19, the 1202 at 102:42:41, P66 and after touchdown P68', () => {
    expect(dskyAt(T(102, 35))).toBe('p63')
    expect(dskyAt(T(102, 38, 30))).toBe('alarm1202')
    expect(dskyAt(T(102, 40))).toBe('p63')
    expect(dskyAt(T(102, 41, 40))).toBe('p64')
    expect(dskyAt(T(102, 42, 20))).toBe('alarm1201')
    expect(dskyAt(T(102, 42, 45))).toBe('alarm1202p64')
    expect(dskyAt(T(102, 44))).toBe('p66')
    expect(dskyAt(T(102, 46))).toBe('p68')
  })

  it("shows nothing of its own outside the landing (the cockpit model's own face then)", () => {
    expect(dskyAt(T(100, 0))).toBeNull()
    expect(dskyAt(T(124, 22))).toBeNull()
  })
})
