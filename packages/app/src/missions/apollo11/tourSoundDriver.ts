import type { Vec3 } from '../../math/tuples'
import type { Apollo11Scene } from './apollo11Scene'
import { enginePlumesAt } from './craftPlacement'
import { padFrame } from './launchSite'
import { puffsAt } from './rcsPuffs'
import { TourSound } from './tourSound'
import { knocksBetween, radioAt } from './tourSoundEvents'
import { soundLevels, type Craft, type SoundMoment } from './tourSoundMix'

// Hears the tour frame by frame: where the camera is from the engines, how high the climb is, how
// fast mission time runs - and gives the sound its levels; starts the countdown's recording as the
// launch reaches it at real time, the knocks as their moments pass at about real time, and keeps
// the radio on while the tour runs at real time.

// Jack King's "Ignition sequence start" (the launch clip's first words) at T-8.3 s, so that its
// "zero" falls on the liftoff signal.
const COUNTDOWN_GET = -8.3

interface SoundFrame {
  scene: Apollo11Scene
  eyeKm: Vec3
  stationId: string
  subject: Craft | null
  deltaSeconds: number
  paused: boolean
}

const STORAGE_KEY = 'toBoldlyGlow.missionSound'

export class TourSoundDriver {
  readonly sound = new TourSound()
  private lastGet: number | null = null
  private failed = false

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

  // A fault in the sound never stops the tour: it is reported once and the sound falls silent.
  update(frame: SoundFrame): void {
    if (this.failed) return
    try {
      this.hear(frame)
    } catch (error) {
      this.failed = true
      this.sound.stop()
      console.warn('Apollo 11 tour sound stopped:', error)
    }
  }

  private hear(frame: SoundFrame): void {
    const { scene, stationId, deltaSeconds } = frame
    const get = scene.get
    this.sound.hold(frame.paused)
    if (frame.paused) return
    const rate = this.lastGet === null || deltaSeconds <= 0 ? 1 : Math.abs(get - this.lastGet) / deltaSeconds
    this.countdown(stationId, get, rate)
    this.knocks(get, rate)
    this.lastGet = get
    const moment: SoundMoment = { stationId, get, rate, subject: frame.subject, rcs: puffsAt(scene, frame.eyeKm).length, engineM: enginesFrom(scene, frame.eyeKm, stationId), heightKm: scene.ascent()?.heightKm ?? null }
    this.sound.update(soundLevels(moment), Math.abs(rate - 1) < 0.1 ? radioAt(get) : null)
  }

  private knocks(get: number, rate: number): void {
    if (this.lastGet === null || rate > 2) return
    for (const knock of knocksBetween(this.lastGet, get)) this.sound.knock(knock.kind, knock.size)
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
