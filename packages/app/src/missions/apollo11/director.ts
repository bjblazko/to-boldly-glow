import { STATION_SHOTS, type PlannedShot } from './stationShots'

// Which shot runs: a moment pinned to the mission time wins (a station told beat by beat); in a
// capped stretch played as takes, each take is one of the station's shots, in turn, for all of it;
// otherwise the station's shots in turn, each for its seconds, round again if the station runs
// longer - the same at the same place every time, so scrubbing back shows what was there.

export interface Running {
  shot: PlannedShot
  // A key for the shot (a change is a cut).
  key: string
  // Seconds into it, and its length (mission seconds for a shot pinned to mission time).
  seconds: number
  length: number
}

// The clock's take: which, how far into it and how long (apollo11Clock.ts).
export interface Take {
  index: number
  seconds: number
  length: number
  capped: boolean
}

export function shotAt(stationId: string, stationSeconds: number, get: number, take?: Take): Running {
  const plan = STATION_SHOTS[stationId]
  const pinned = plan.pinned?.findIndex((p) => get >= p.from && get < p.to) ?? -1
  if (pinned >= 0) return pinnedShot(stationId, pinned, get, take)
  if (take?.capped) return inTake(plan.shots, `${stationId}:take${take.index}`, take)
  return inTurn(stationId, plan.shots, stationSeconds)
}

function pinnedShot(stationId: string, index: number, get: number, take?: Take): Running {
  const p = STATION_SHOTS[stationId].pinned![index]
  if (p.takes && take?.capped) return inTake(p.takes, `${stationId}:pin${index}:take${take.index}`, take)
  return { shot: p, key: `${stationId}:pin${index}`, seconds: get - p.from, length: p.to - p.from }
}

// A take's shot: one of the list in turn, for all of the take.
function inTake(shots: PlannedShot[], key: string, take: Take): Running {
  return { shot: shots[take.index % shots.length], key, seconds: take.seconds, length: take.length }
}

// The shots in turn, each for its seconds, round again.
function inTurn(stationId: string, shots: PlannedShot[], stationSeconds: number): Running {
  const round = shots.reduce((sum, s) => sum + s.seconds, 0)
  let t = stationSeconds % round
  const lap = Math.floor(stationSeconds / round)
  for (const [index, shot] of shots.entries()) {
    if (t < shot.seconds) return { shot, key: `${stationId}:${lap}:${index}`, seconds: t, length: shot.seconds }
    t -= shot.seconds
  }
  const last = shots.length - 1
  return { shot: shots[last], key: `${stationId}:${lap}:${last}`, seconds: 0, length: shots[last].seconds }
}
