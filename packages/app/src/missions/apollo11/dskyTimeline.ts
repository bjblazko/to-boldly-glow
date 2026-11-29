// What Eagle's DSKY showed through the landing (the data pipeline's apollo/dskyFaces.ts draws each
// state), by mission time. From the ALSJ's landing transcript: the 1202 alarm called at 102:38:26
// (Houston's Go at 102:38:53) and again up at 102:39:02 (the Mission Report's Table 5-I) until
// Aldrin's note at 102:39:14; P64 at 102:41:35; the 1201 at 102:42:19 (Go at 102:42:25); the 1202
// at 102:42:41; P66 at 102:43:22; touchdown at 102:45:40, the engine off at 102:45:44, P68 after.
// How long an alarm's code stayed up is APPROX (until the Go, or some ten seconds).

export type DskyState = 'p63' | 'alarm1202' | 'p64' | 'alarm1201' | 'alarm1202p64' | 'p66' | 'p68'

const T = (hours: number, minutes: number, seconds = 0) => hours * 3600 + minutes * 60 + seconds

// From each moment on (until the next).
const STATES: [number, DskyState | null][] = [
  [T(102, 20), 'p63'],
  [T(102, 38, 26), 'alarm1202'],
  [T(102, 38, 53), 'p63'],
  [T(102, 39, 2), 'alarm1202'],
  [T(102, 39, 14), 'p63'],
  [T(102, 41, 35), 'p64'],
  [T(102, 42, 19), 'alarm1201'],
  [T(102, 42, 30), 'p64'],
  [T(102, 42, 41), 'alarm1202p64'],
  [T(102, 42, 53), 'p64'],
  [T(102, 43, 22), 'p66'],
  [T(102, 45, 44), 'p68'],
  [T(102, 50), null],
]

// The DSKY's state at `get`, or null where the tour leaves the cockpit model's own face.
export function dskyAt(get: number): DskyState | null {
  let state: DskyState | null = null
  for (const [from, s] of STATES) if (get >= from) state = s
  return state
}
