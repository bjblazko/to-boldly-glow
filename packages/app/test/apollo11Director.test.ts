import { mat4 } from 'gl-matrix'
import { describe, expect, it } from 'vitest'
import { shotAt } from '../src/missions/apollo11/director'
import { screenPoint } from '../src/missions/apollo11/composition'
import { flipShot, frame, lensFov, sunInFrameOf, type ShotContext, type ShotSpec } from '../src/missions/apollo11/shots'
import { STATION_SHOTS, type PinnedShot, type PlannedShot } from '../src/missions/apollo11/stationShots'
import { APOLLO11_STATIONS } from '../src/missions/apollo11/apollo11Stations'

const FAR = new Set(['body'])
const CLOSE = new Set(['detail', 'hull', 'watch', 'ground'])

// A station told beat by beat (the camera language's pilot, spec 2026-12-06): its pinned shots
// cover all of it, one after the other; the others play their list round.
function beats(stationId: string): boolean {
  const station = APOLLO11_STATIONS.find((s) => s.id === stationId)!
  const pins = [...(STATION_SHOTS[stationId].pinned ?? [])].sort((a, b) => a.from - b.from)
  return pins.length > 0 && pins[0].from <= station.from && pins.at(-1)!.to >= station.to && pins.every((p, i) => i === 0 || p.from === pins[i - 1].to)
}
const sequence = (stationId: string) => (beats(stationId) ? [...STATION_SHOTS[stationId].pinned!].sort((a, b) => a.from - b.from) : STATION_SHOTS[stationId].shots)

describe("the tour's shots", () => {
  it('tells the landing beat by beat', () => {
    expect(beats('landing')).toBe(true)
  })

  it('has shots for every station, a far one and a close one among them', () => {
    for (const station of APOLLO11_STATIONS) {
      // With the shots of a stretch played as takes.
      const specs: ShotSpec[] = sequence(station.id).flatMap((s: PinnedShot | PlannedShot) => [s.spec, ...('takes' in s ? (s.takes ?? []) : []).map((t) => t.spec)])
      const kinds = specs.map((s) => s.kind)
      // Far: a body behind the craft - or on the Moon's ground, a long lens from far off.
      const far = (s: (typeof specs)[number]) => FAR.has(s.kind) || (s.kind === 'ground' && (s.lens === 'tele' || s.lens === 'longTele')) || (s.kind === 'orbit' && s.distance >= 1000)
      expect(specs.some(far), station.id).toBe(true)
      expect(kinds.some((k) => CLOSE.has(k)), station.id).toBe(true)
    }
  })

  it('never cuts to the same lens and kind again', () => {
    for (const id of Object.keys(STATION_SHOTS)) {
      const shots = sequence(id)
      // Played round, the last shot is followed by the first; told beat by beat, by nothing.
      shots.slice(0, beats(id) ? -1 : undefined).forEach((shot, i) => {
        const next = shots[(i + 1) % shots.length]
        expect(shot.spec.lens === next.spec.lens && shot.spec.kind === next.spec.kind, `${id} ${i}`).toBe(false)
      })
    }
  })

  it('plays a shot a take where time is capped, the same at the same place, and a pinned moment wins', () => {
    const take = (index: number) => ({ index, seconds: 2, length: 7, capped: true })
    const first = shotAt('earthOrbit', 0, 3600, take(0))
    const later = shotAt('earthOrbit', 8, 5000, take(1))
    expect(first.key).not.toBe(later.key)
    expect(first.shot).not.toBe(later.shot)
    expect(shotAt('earthOrbit', 8, 5000, take(1))).toEqual(later)
    expect(shotAt('liftoff', 30, 124 * 3600 + 22 * 60).shot.spec.kind).toBe('ground')
  })
})

describe('framing a shot', () => {
  const context: ShotContext = {
    seconds: 0,
    subjectKm: [0, 0, 0],
    turn: mat4.create(),
    velocity: [1.6, 0, 0],
    up: [0, 0, 1],
    size: 11,
    centre: [0, 0, 0],
    earthKm: [-380_000, 0, 0],
    moonKm: [0, -1850, 0],
    toSun: [0, 1, 0],
    otherKm: null,
    otherTurn: null,
    siteKm: null,
    siteUp: null,
  }

  it('puts the body behind the craft, the craft its share of the picture', () => {
    const f = frame({ kind: 'body', lens: 'longTele', body: 'moon', share: 0.02 }, context)
    // The eye on the far side from the Moon, looking at the craft (and on to the Moon).
    expect(f.eyeKm[1]).toBeGreaterThan(0)
    const distanceM = Math.hypot(...f.eyeKm) * 1000
    expect(11 / (2 * distanceM * Math.tan(lensFov('longTele') / 2))).toBeCloseTo(0.02, 4)
  })

  it('stands a fixed camera still beside the craft, a drifting one goes round', () => {
    const fixed = (seconds: number) => frame({ kind: 'orbit', lens: 'normal', distance: 50, azimuth: 30, elevation: 10 }, { ...context, seconds })
    expect(fixed(5).eyeKm).toEqual(fixed(0).eyeKm)
    const drifting = (seconds: number) => frame({ kind: 'orbit', lens: 'normal', distance: 50, azimuth: 30, elevation: 10, drift: 3 }, { ...context, seconds })
    expect(drifting(5).eyeKm).not.toEqual(drifting(0).eyeKm)
  })

  it('puts a hull shot right against the hull', () => {
    const f = frame({ kind: 'hull', lens: 'ultraWide', eye: [2.6, 1.2, 0.9], look: [0, 10.4, 0] }, context)
    expect(Math.hypot(...f.eyeKm) * 1000).toBeLessThan(3.2)
  })
})

describe('the mix of shots', () => {
  it('has a far shot (a body behind) at most once a station', () => {
    for (const [id, plan] of Object.entries(STATION_SHOTS)) expect(plan.shots.filter((s) => s.spec.kind === 'body').length, id).toBeLessThanOrEqual(1)
  })
})

describe('light on a camera beside the craft', () => {
  it('takes the side the Sun is on', () => {
    const lit = { seconds: 0, subjectKm: [0, 0, 0], turn: mat4.create(), velocity: [1, 0, 0], up: [0, 0, 1], size: 11, centre: [0, 0, 0], earthKm: [1e5, 0, 0], moonKm: [0, 1e5, 0], toSun: [-1, 0, 0], otherKm: null, otherTurn: null, siteKm: null, siteUp: null } as ShotContext
    // Asked for from ahead (azimuth 180 = in front, the Sun behind the craft), it goes behind: sunward.
    const spec = { kind: 'orbit', lens: 'normal', distance: 50, azimuth: 180, elevation: 0 } as const
    const f = frame(spec, { ...lit, flipped: flipShot(spec, lit) })
    expect(f.eyeKm[0]).toBeLessThan(0)
  })

  it('of two sides, takes the one the light rakes across rather than the one lit from the camera', () => {
    // The Sun 72.5 degrees off ahead: from ahead of the craft (+x) the light comes 72.5 degrees off
    // the camera's own side, nearly flat; from behind it (-x) 107.5 degrees off, across the hull and
    // a little against the camera.
    const angle = (72.5 * Math.PI) / 180
    const lit = { seconds: 0, subjectKm: [0, 0, 0], turn: mat4.create(), velocity: [1, 0, 0], up: [0, 0, 1], size: 11, centre: [0, 0, 0], earthKm: [1e5, 0, 0], moonKm: [0, 1e5, 0], toSun: [Math.cos(angle), Math.sin(angle), 0], otherKm: null, otherTurn: null, siteKm: null, siteUp: null } as ShotContext
    const spec = { kind: 'orbit', lens: 'normal', distance: 50, azimuth: 180, elevation: 0 } as const
    const f = frame(spec, { ...lit, flipped: flipShot(spec, lit) })
    expect(f.eyeKm[0]).toBeLessThan(0)
  })
})

// Shot as a film (2026-12-13): a camera beside the craft placed by where the Sun is, not by where
// the craft flies - the light across the hull from the side, or against it - whatever its orbit.
describe('a camera placed by the Sun', () => {
  const context: ShotContext = {
    seconds: 0, subjectKm: [0, 0, 0], turn: mat4.create(), velocity: [1.6, 0, 0], up: [0, 0, 1], size: 30, centre: [0, 0, 0],
    earthKm: [0, 0, -6570], moonKm: [380_000, 0, 0], toSun: [0, 1, 0], otherKm: null, otherTurn: null, siteKm: null, siteUp: null,
  }
  // The angle (degrees) between the camera and the Sun, seen from the craft, across its orbit's plane.
  const sunAngle = (eyeKm: number[], toSun: number[]) => {
    const flat = (v: number[]) => [v[0], v[1]]
    const [a, b] = [flat(eyeKm), flat(toSun)]
    return (Math.acos((a[0] * b[0] + a[1] * b[1]) / (Math.hypot(...a) * Math.hypot(...b))) * 180) / Math.PI
  }

  it('stands the asked angle round from the Sun: 100 degrees, light from the side; 150, against it', () => {
    for (const angle of [100, 150, -150]) {
      const f = frame({ kind: 'orbit', lens: 'normal', distance: 80, azimuth: 0, elevation: 0, sunAngle: angle }, context)
      expect(sunAngle(f.eyeKm, context.toSun)).toBeCloseTo(Math.abs(angle), 0)
    }
  })

  it('wherever the Sun is round the orbit', () => {
    const toSun: [number, number, number] = [Math.SQRT1_2, -Math.SQRT1_2, 0]
    const f = frame({ kind: 'orbit', lens: 'normal', distance: 80, azimuth: 0, elevation: 0, sunAngle: 120 }, { ...context, toSun })
    expect(sunAngle(f.eyeKm, toSun)).toBeCloseTo(120, 0)
  })

  it('keeps a move round the craft as a move from there', () => {
    const spec = { kind: 'orbit' as const, lens: 'normal' as const, distance: 80, azimuth: 0, elevation: 0, sunAngle: 100, to: { azimuth: 30 } }
    const end = frame(spec, { ...context, seconds: 10, length: 10 })
    expect(sunAngle(end.eyeKm, context.toSun)).toBeCloseTo(130, 0)
  })

  it('stays where the Sun put it at the cut, the light then sweeping over the craft as the orbit turns', () => {
    const later: [number, number, number] = [Math.SQRT1_2, Math.SQRT1_2, 0]
    const f = frame({ kind: 'orbit', lens: 'normal', distance: 80, azimuth: 0, elevation: 0, sunAngle: 100 }, { ...context, toSun: later, sunAtCut: sunInFrameOf(context) })
    expect(sunAngle(f.eyeKm, context.toSun)).toBeCloseTo(100, 0)
  })

  it("goes over or under the orbit's plane to the Sun's side, never looking at the dark side from the other", () => {
    // The Sun well below the orbit's plane (up is +z): a camera asked for 30 degrees up goes 30 down.
    const toSun: [number, number, number] = [0, 0.6, -0.8]
    const f = frame({ kind: 'orbit', lens: 'normal', distance: 80, azimuth: 0, elevation: 30, sunAngle: 105 }, { ...context, toSun })
    expect(f.eyeKm[2]).toBeLessThan(0)
    const g = frame({ kind: 'orbit', lens: 'normal', distance: 80, azimuth: 0, elevation: 30, sunAngle: 105 }, context)
    expect(g.eyeKm[2]).toBeGreaterThan(0)
  })

  it('keeps its angle to the Sun in space, even with the Sun far out of the orbit’s plane', () => {
    const toSun: [number, number, number] = [0, 0.4, -Math.sqrt(1 - 0.16)]
    for (const sunAngle of [105, 150]) {
      const f = frame({ kind: 'orbit', lens: 'normal', distance: 80, azimuth: 0, elevation: 8, sunAngle }, { ...context, toSun })
      const d = f.eyeKm.map((v) => v / Math.hypot(...f.eyeKm))
      const angle = (Math.acos(d[0] * toSun[0] + d[1] * toSun[1] + d[2] * toSun[2]) * 180) / Math.PI
      expect(angle).toBeCloseTo(sunAngle, 0)
    }
  })

  it('is never turned round at the cut (the Sun already chose its side)', () => {
    expect(flipShot({ kind: 'orbit', lens: 'normal', distance: 80, azimuth: 0, elevation: 10, sunAngle: 150 }, context)).toBe(false)
  })
})

// The picture the viewer sees is only what the tour's panel (right) and bar (below) leave free
// (2026-12-13: the stack was composed half out of it). A shot is composed in that part, and the
// craft kept whole inside it.
describe('composing in the part of the picture left free', () => {
  const context: ShotContext = {
    seconds: 0, subjectKm: [0, 0, 0], turn: mat4.create(), velocity: [1.6, 0, 0], up: [0, 0, 1], size: 35, centre: [0, 0, 0],
    earthKm: [0, 0, -6570], moonKm: [380_000, 0, 0], toSun: [0, 1, 0], otherKm: null, otherTurn: null, siteKm: null, siteUp: null, aspect: 16 / 9,
  }
  // Left of a column on the right, above the bar: its middle and half its size in the picture (-1..1).
  const visible = { centre: [0, 0.05] as [number, number], half: [0.6, 0.8] as [number, number] }
  const box = (f: ReturnType<typeof frame>, c: ShotContext) => {
    const middle = screenPoint(f, c.subjectKm, c.aspect!)!
    const distance = Math.hypot(...f.eyeKm.map((v, k) => v - c.subjectKm[k])) * 1000
    const ry = (c.size / 2 / distance) / Math.tan(f.fov / 2)
    return { middle, rx: ry / c.aspect!, ry }
  }

  it('puts the craft where the shot asks, counted in that part', () => {
    const small = { ...context, size: 4 }
    const f = frame({ kind: 'orbit', lens: 'normal', distance: 200, azimuth: 90, elevation: 0, compose: [-0.3, 0.2] }, { ...small, visible })
    const { middle } = box(f, small)
    expect(middle[0]).toBeCloseTo(visible.centre[0] - 0.3 * visible.half[0], 2)
    expect(middle[1]).toBeCloseTo(visible.centre[1] + 0.2 * visible.half[1], 2)
  })

  it('keeps all of it inside that part: nearer the middle, or the camera backed off', () => {
    for (const [distance, compose] of [[60, [-0.3, 0.15]], [25, [-0.3, 0.15]], [110, [0.6, -0.5]]] as [number, [number, number]][]) {
      const f = frame({ kind: 'orbit', lens: 'normal', distance, azimuth: 90, elevation: 10, compose }, { ...context, visible })
      const { middle, rx, ry } = box(f, context)
      expect(middle[0] - rx).toBeGreaterThanOrEqual(visible.centre[0] - visible.half[0] - 1e-3)
      expect(middle[0] + rx).toBeLessThanOrEqual(visible.centre[0] + visible.half[0] + 1e-3)
      expect(middle[1] - ry).toBeGreaterThanOrEqual(visible.centre[1] - visible.half[1] - 1e-3)
      expect(middle[1] + ry).toBeLessThanOrEqual(visible.centre[1] + visible.half[1] + 1e-3)
    }
  })

  it('with the interface hidden, uses the whole picture', () => {
    const f = frame({ kind: 'orbit', lens: 'normal', distance: 200, azimuth: 90, elevation: 0, compose: [-0.3, 0.2] }, { ...context, size: 4 })
    expect(screenPoint(f, context.subjectKm, context.aspect!)![0]).toBeCloseTo(-0.3, 2)
  })
})

// The owner, 2026-12-13: a shot of the craft small against Earth that only stays is dull; a zoom in
// would be a dolly zoom, confusing here - a camera move in to the craft instead, its side seen at
// the end.
describe('a camera moving in from the body behind the craft to its side', () => {
  const context: ShotContext = {
    seconds: 0, length: 10, subjectKm: [0, 0, 0], turn: mat4.create(), velocity: [1.6, 0, 0], up: [0, 0, 1], size: 17, centre: [0, 0, 0],
    earthKm: [-60_000, -20_000, 0], moonKm: [380_000, 0, 0], toSun: [0, 1, 0], otherKm: null, otherTurn: null, siteKm: null, siteUp: null,
  }
  const spec: ShotSpec = { kind: 'body', lens: 'wide', body: 'earth', share: 0.1, aside: 0.5, approach: { distance: 45, elevation: 10, sunAngle: 105 } }
  const distance = (f: ReturnType<typeof frame>) => Math.hypot(...f.eyeKm) * 1000

  it('starts as the shot of the body behind the craft, and ends beside it, light across its side', () => {
    const still = frame({ kind: 'body', lens: 'wide', body: 'earth', share: 0.1, aside: 0.5 }, context)
    const start = frame(spec, context)
    start.eyeKm.forEach((v, k) => expect(v).toBeCloseTo(still.eyeKm[k], 6))
    const end = frame(spec, { ...context, seconds: 10 })
    expect(distance(end)).toBeCloseTo(45, 0)
    const d = end.eyeKm.map((v) => v / Math.hypot(...end.eyeKm))
    expect((Math.acos(d[1]) * 180) / Math.PI).toBeCloseTo(105, 0)
  })

  it('moves in all the way, never back, without a jump - and with one lens (no zoom)', () => {
    let last = frame(spec, context)
    for (let t = 0.1; t <= 10; t += 0.1) {
      const now = frame(spec, { ...context, seconds: t })
      expect(distance(now)).toBeLessThanOrEqual(distance(last) + 1e-6)
      expect(Math.hypot(...now.eyeKm.map((v, k) => v - last.eyeKm[k])) * 1000).toBeLessThan(20)
      expect(now.fov).toBe(last.fov)
      last = now
    }
  })
})
