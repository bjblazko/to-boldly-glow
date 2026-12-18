import type { Vec3 } from '../../math/tuples'
import type { Apollo11Scene } from './apollo11Scene'
import { enginePlumesAt } from './craftPlacement'
import { padFrame } from './launchSite'
import { TourSound } from './tourSound'
import { soundLevels, type SoundMoment } from './tourSoundMix'

// Hears the tour frame by frame: where the camera is from the engines, how high the climb is, how
// fast mission time runs - and gives the sound its levels; starts the countdown's recording as the
// launch reaches it at real time.

// Jack King's "Ignition sequence start" (the launch clip's first words) at T-8.3 s, so that its
// "zero" falls on the liftoff signal.
const COUNTDOWN_GET = -8.3

const STORAGE_KEY = 'toBoldlyGlow.missionSound'

export class TourSoundDriver {
  readonly sound = new TourSound()
  private lastGet: number | null = null

  // `toggle`: the settings' switch for the tours' sounds (on unless switched off, remembered).
  constructor(toggle: HTMLInputElement) {
    toggle.checked = stored() !== 'off'
    this.sound.setEnabled(toggle.checked)
    toggle.addEventListener('change', () => {
      this.sound.setEnabled(toggle.checked)
      store(toggle.checked ? 'on' : 'off')
    })
  }

  start(): void {
    this.sound.start()
    this.lastGet = null
  }

  stop(): void {
    this.sound.stop()
  }

  update(frame: { scene: Apollo11Scene; eyeKm: Vec3; stationId: string; deltaSeconds: number; paused: boolean }): void {
    const { scene, stationId, deltaSeconds } = frame
    const get = scene.get
    this.sound.hold(frame.paused)
    if (frame.paused) return
    const rate = this.lastGet === null || deltaSeconds <= 0 ? 1 : Math.abs(get - this.lastGet) / deltaSeconds
    this.countdown(stationId, get, rate)
    this.lastGet = get
    const moment: SoundMoment = { stationId, get, rate, engineM: enginesFrom(scene, frame.eyeKm, stationId), heightKm: scene.ascent()?.heightKm ?? null }
    this.sound.update(soundLevels(moment))
  }

  // The countdown's recording, as the launch passes its moment at real time (not when jumped past).
  private countdown(stationId: string, get: number, rate: number): void {
    const passing = this.lastGet !== null && this.lastGet < COUNTDOWN_GET && get >= COUNTDOWN_GET
    if (stationId === 'launch' && passing && rate < 2) this.sound.say('countdown')
  }
}

function stored(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

function store(value: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, value)
  } catch {
    // Blocked storage: the choice holds for this page only.
  }
}

// From the camera to the nearest burning engine (m); on the pad before they light, to the pad.
function enginesFrom(scene: Apollo11Scene, eyeKm: Vec3, stationId: string): number | null {
  const plumes = enginePlumesAt(scene, eyeKm)
  if (plumes.length) return Math.min(...plumes.map((plume) => Math.hypot(...plume.exit)))
  if (stationId !== 'launch') return null
  const earth = scene.earthKm()
  const pad = padFrame(scene.get).place
  return Math.hypot(...[0, 1, 2].map((k) => (earth[k] + pad[k] - eyeKm[k]) * 1000))
}
