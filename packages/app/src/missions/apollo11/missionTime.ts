// Apollo 11's mission time as a reader counts it: days, hours, minutes and seconds since the
// launch, the largest unit first and none still at zero - in place of NASA's ground elapsed time
// (GET, hhh:mm:ss), which the tour counts in. `day`: the language's short word for days.

function parts(seconds: number): { d: number; h: number; m: number; s: number } {
  const whole = Math.max(0, Math.floor(seconds))
  return { d: Math.floor(whole / 86400), h: Math.floor((whole % 86400) / 3600), m: Math.floor((whole % 3600) / 60), s: whole % 60 }
}

// Days and hours as far as they are there (an hour shown once there is a day).
function large({ d, h }: { d: number; h: number }, day: string): string[] {
  if (d > 0) return [`${d} ${day}`, `${h} h`]
  return h > 0 ? [`${h} h`] : []
}

// The running clock, to the second; before the launch counting down (T−15 s).
export function missionClock(seconds: number, day: string): string {
  if (seconds < 0) {
    const left = parts(Math.ceil(-seconds))
    return `T\u2212${left.m > 0 ? `${left.m} min ` : ''}${left.s} s`
  }
  const t = parts(seconds)
  return [...large(t, day), `${t.m} min`, `${String(t.s).padStart(2, '0')} s`].join(' ')
}

// A moment (a station's start), to the minute.
export function missionWhen(seconds: number, day: string): string {
  const t = parts(seconds)
  return [...large(t, day), `${t.m} min`].join(' ')
}

// A mark on the timeline, short and never broken: hours within the first day, then days rounded to a tenth.
export function missionMark(seconds: number, { day, decimal }: { day: string; decimal: string }): string {
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}\u00a0h`
  return `${(Math.round(seconds / 8640) / 10).toFixed(1).replace('.', decimal)}\u00a0${day}`
}
