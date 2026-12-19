import type { BodySharpener, FinerMaps } from '../../bodies/bodyRenderer'
import { TourSoundDriver } from './tourSoundDriver'
import { vec3 } from 'gl-matrix'
import type { CameraDirector, CameraSnapshot } from '../../camera/cameraDirector'
import type { CameraLens } from '../../camera/cameraLens'
import { NO_LENS_SHIFT, VERTICAL_FOV_RADIANS, type Viewpoint } from '../../camera/viewpoint'
import type { DisplaySettings, LessonDisplaySnapshot } from '../../hud/displaySettings'
import { locale, msg } from '../../i18n/i18n'
import { radioWords } from './radioSubtitles'
import type { Vec3 } from '../../math/tuples'
import type { ScenePlayer } from '../../scene/scenePlayers'
import type { SceneLayout } from '../../scene/sceneLayout'
import type { ModelContext } from '../../spacecraft/modelRenderer'
import { encounterGoal, steerCamera } from '../missionCamera'
import type { MissionTourUi } from '../missionTourUi'
import type { TourShuttle } from '../tourShuttle'
import { Apollo11Clock, type ClockMoment } from './apollo11Clock'
import { Apollo11CraftRenderer } from './apollo11CraftRenderer'
import { MoonRegionRenderer } from './moonRegionRenderer'
import { LaunchWorld } from './launchWorld'
import { Apollo11Scene, KM_PER_UNIT, type Craft } from './apollo11Scene'
import { FILM_CUT, TOUR_CUT, type Apollo11Cut } from './apollo11Cut'
import { FilmScreen } from './filmScreen'
import type { FilmLook } from '../../bloom/filmLook'
import { loadApollo11Trajectory } from './apollo11Trajectory'
import { worldFloorUnits, type Framing } from './chaseShot'
import { tourCamera, type ShotMemory, type TourCamera } from './apollo11Camera'
import type { ShotView } from './cutAngle'
import type { Site } from './lunarGround'
import { missionClock } from './missionTime'
import type { MissionNarration } from '../missionNarration'
import { TourNarrator } from './tourNarrator'
import { card, outline, screenRoom, scrubbable } from './apollo11TourPanel'

// Earth's and the Moon's maps fine enough for the tour's low orbits (some 5 and 1.3 km a pixel; the
// app starts with lighter ones).
const FINER_MAPS: Record<string, FinerMaps> = {
  earth: { textureUrl: 'textures/earth-8k.jpg' },
  moon: { textureUrl: 'textures/moon-8k.jpg', bumpMapUrl: 'textures/moon_bump-4k.jpg' },
}

export interface Apollo11TourParts {
  camera: CameraDirector
  lens: CameraLens
  display: DisplaySettings
  // The bodies' finer maps: Earth's and the Moon's for the low orbits, loaded when the tour starts.
  gpu: { models: ModelContext; bodies?: BodySharpener }
  ui: MissionTourUi
  shuttle: TourShuttle
  // The settings' switch for the tour's sounds.
  soundToggle: HTMLInputElement
  // The narrator, reading each station as it arrives.
  narration?: MissionNarration
  activeChanged(active: boolean): void
}

interface Running {
  cut: Apollo11Cut
  clock: Apollo11Clock
  scene: Apollo11Scene
  borrowed: { camera: CameraSnapshot; display: LessonDisplaySnapshot; maxRadius: number; fov: number }
  framing: Framing | null
  // Whose shot it is (the craft whose cabin an inside shot is in), and the camera last placed.
  subject?: Craft
  camera?: TourCamera | null
  // The jog and shuttle's speed (0: the tour plays as it does).
  rate: number
  // The running shot's directions, kept for as long as it runs.
  shot: ShotMemory | null
  // Where the last frame saw its craft from, to cut away from (cutAngle.ts).
  last?: ShotView
  // The ground's height at Tranquility Base, for cameras standing on it (once its terrain is in).
  groundAt?: (east: number, north: number) => number | null
}

const MAX_TOUR_RADIUS = 6000

// On the pad and on the way up (the launch's stations): the launch's world is drawn round it.
const CLIMB_STATIONS = new Set(['launch', 'ascent'])
function onTheClimb(running: Running): boolean {
  return CLIMB_STATIONS.has(running.cut.stations[running.clock.moment.stationIndex]?.id)
}

// Its height in the status line: metres near the ground, kilometres from 10 km.
function heightOf(km: number | undefined): string {
  if (km === undefined) return ''
  return km < 10 ? `${Math.round(km * 1000).toLocaleString()} m` : `${Math.round(km).toLocaleString()} km`
}
const SITE_RADIUS_KM = 1735.47
// The clock on by a frame: shuttled at its speed, or playing as it does.
function advance(running: Running, deltaSeconds: number): ClockMoment {
  if (running.rate === 0) return running.clock.update(deltaSeconds)
  running.clock.seek(running.clock.position + deltaSeconds * running.rate)
  return running.clock.moment
}

function prefersReducedMotion(): boolean {
  return globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}

// Runs the Apollo 11 tour: takes the camera and the scene from the explore view, plays the
// stations at true scale and gives everything back when it ends.
export class Apollo11TourSession implements ScenePlayer {
  private running: Running | null = null
  private starting = 0
  private readonly craft: Apollo11CraftRenderer
  private readonly region: MoonRegionRenderer
  private readonly launchWorld: LaunchWorld
  private readonly sound: TourSoundDriver
  private readonly narrator: TourNarrator
  private readonly film = new FilmScreen(document.body)
  private place: (stationId: string | null) => void = () => {}

  constructor(private readonly parts: Apollo11TourParts) {
    this.craft = new Apollo11CraftRenderer(parts.gpu.models)
    this.region = new MoonRegionRenderer(parts.gpu.models)
    this.launchWorld = new LaunchWorld(parts.gpu.models)
    this.sound = new TourSoundDriver(parts.soundToggle)
    this.narrator = new TourNarrator(parts.narration, this.sound.sound)
  }

  get active(): boolean {
    return this.running !== null
  }

  setPlace(place: (stationId: string | null) => void): void {
    this.place = place
  }

  // The region first: the ground cap round the site is laid with its maps.
  private async loadGround(site: Site): Promise<void> {
    for (const [id, maps] of Object.entries(FINER_MAPS)) void this.parts.gpu.bodies?.sharpen(id, maps)
    await Promise.all([this.region.load({ ...site, radius: 42_000 }), this.launchWorld.load()])
    await this.craft.load(site, this.region.maps)
  }

  // `film`: its cinema cut (apollo11FilmStations.ts, filmScreen.ts) rather than the tour.
  async start(stationIndex: number | null = null, film = false): Promise<void> {
    this.stop()
    const attempt = ++this.starting
    const trajectory = await loadApollo11Trajectory()
    const scene = new Apollo11Scene(trajectory)
    const site = siteOf(scene)
    await this.loadGround(site)
    if (attempt !== this.starting) return
    const cut = film ? FILM_CUT : TOUR_CUT
    const clock = new Apollo11Clock(cut.stations, { arrived: (index) => this.arrived(index), ended: () => this.ended() }, !prefersReducedMotion())
    const running: Running = { cut, clock, scene, borrowed: this.borrow(), framing: null, rate: 0, shot: null }
    this.running = running
    if (film) this.openFilm(running)
    else this.openTour(running)
    this.parts.activeChanged(true)
    this.begin(clock)
    if (stationIndex !== null && stationIndex > 0) clock.jumpTo(stationIndex)
  }

  private openFilm({ clock }: Running): void {
    this.film.open({ togglePause: () => clock.setPaused(!clock.isPaused), close: () => this.stop() })
  }

  private openTour(running: Running): void {
    const { clock } = running
    this.parts.ui.open(outline(running.cut), {
      // While shuttled, Pause stops it where it is.
      togglePause: () => {
        if (running.rate !== 0) running.rate = 0
        clock.setPaused(running.rate === 0 && !clock.isPaused)
        this.narrator.hold(clock.isPaused)
      },
      previous: () => clock.jumpTo(clock.moment.stationIndex - 1),
      next: () => clock.jumpTo(clock.moment.stationIndex + 1),
      jumpTo: (index) => clock.jumpTo(index),
      close: () => this.stop(),
    })
    this.parts.shuttle.attach(scrubbable(running, () => this.narrator.stop()))
  }

  // The film ends on its last picture, held a moment, and gives the explore view back.
  private ended(): void {
    if (this.running?.cut.film) window.setTimeout(() => this.stop(), 3000)
    else this.parts.ui.ended()
  }

  filmLook(): FilmLook | null {
    return this.running?.cut.film ? this.film.look() : null
  }

  shutter(): number | null {
    return this.running?.cut.film ? this.film.fps : null
  }

  stop(): void {
    this.starting++
    const running = this.running
    if (!running) return
    this.running = null
    this.sound.stop()
    this.narrator.stop()
    this.film.close()
    this.parts.ui.close()
    this.parts.shuttle.detach()
    this.place(null)
    this.giveBack(running.borrowed)
    this.parts.activeChanged(false)
  }

  update(deltaSeconds: number): void {
    const running = this.running
    if (!running) return
    const moment = advance(running, deltaSeconds)
    running.groundAt = this.craft.groundHeight ?? undefined
    const station = running.cut.stations[moment.stationIndex]
    const room = this.room()
    const camera = tourCamera(running.scene, { stationId: station.id, stationSeconds: running.clock.position - running.cut.starts[moment.stationIndex], get: moment.get, take: moment.take, piece: moment.piece, inOrbit: station.maxRate !== undefined, aspect: globalThis.innerWidth / Math.max(1, globalThis.innerHeight), visible: room.visible }, running)
    const focus: Craft = camera?.subject ?? 'columbia'
    running.subject = focus
    running.camera = camera
    if (camera) this.steer(running, camera.framing)
    this.hear(running, moment, station.id, deltaSeconds)
    this.show(running, moment, focus)
  }

  // The film's subtitles; the tour's panel and bar.
  private show(running: Running, moment: ClockMoment, focus: Craft): void {
    if (running.cut.film) return this.film.say(radioWords(moment.get, locale))
    this.parts.ui.update({ stationIndex: moment.stationIndex, fade: moment.fade, paused: running.rate === 0 && (moment.paused || moment.ended), travelling: false }, this.status(running, moment, focus))
    this.parts.shuttle.update()
  }

  // The film between its bars; the tour beside its panel and above its bar.
  private room(): ReturnType<typeof screenRoom> {
    return this.running?.cut.film ? this.film.room() : screenRoom()
  }

  // The sound starts with the clock.
  private begin(clock: Apollo11Clock): void {
    this.sound.start()
    clock.start()
  }

  // The tour's sound for the frame: silent while it stands still.
  private hear(running: Running, moment: ClockMoment, stationId: string, deltaSeconds: number): void {
    if (!running.framing) return
    const still = running.rate === 0 && (moment.paused || moment.ended)
    this.sound.update({ scene: running.scene, eyeKm: running.framing.eyeKm, stationId, subject: running.subject ?? null, deltaSeconds, paused: still })
  }

  layout(): SceneLayout | null {
    return this.running ? this.running.scene.layout(!onTheClimb(this.running)) : null
  }

  updateOverlays(_layout: SceneLayout, viewpoint: Viewpoint): void {
    const running = this.running
    if (!running?.framing) return
    this.region.prepare(viewpoint, running.scene, running.framing.eyeKm)
    const { scene } = running
    this.launchWorld.prepare(viewpoint, { get: scene.get, eyeKm: running.framing.eyeKm, earthKm: scene.earthKm(), toSun: scene.toSun, shown: onTheClimb(running) ? 1 : 0 })
    // The eye as the shot placed it, in double precision - read back from the view matrix (float32,
    // turning about a point far ahead) it would shake by metres.
    this.craft.prepare(viewpoint, running.scene, { km: running.framing.eyeKm, fov: this.parts.lens.fov, lensShift: this.parts.lens.lensShift, inside: running.framing.inside ? running.subject : null })
  }

  encodeBeforeScene(encoder: GPUCommandEncoder): void {
    if (!this.running) return
    this.craft.encodeShadows(encoder)
    this.launchWorld.encodeHeaps(encoder)
  }

  drawBehindBodies(): void {}

  drawInFrontOfBodies(pass: GPURenderPassEncoder): void {
    if (!this.running) return
    this.launchWorld.draw(pass)
    this.region.draw(pass)
    this.craft.draw(pass)
  }

  drawOverlays(): void {}

  drawsSoft(): boolean {
    return this.running !== null && this.craft.drawsSoft()
  }

  drawSoft(pass: GPURenderPassEncoder, depth: GPUTextureView): void {
    this.craft.drawSoft(pass, depth)
  }

  private steer(running: Running, framing: Framing): void {
    running.framing = framing
    const look = vec3.normalize(vec3.create(), vec3.sub(vec3.create(), framing.lookKm, framing.eyeKm))
    const { lens, camera } = this.parts
    lens.fov = framing.fov
    lens.lensShift = this.room().lensShift
    // The orbit camera turns about a point ahead along the look, as far as its zoom floor: what it
    // looks at is drawn in the metre pass, so the floor can follow the ground alone.
    const floor = worldFloorUnits(groundKm(running.scene, framing.eyeKm))
    lens.setLessonZoomFloor(floor)
    const distanceUnits = floor * 1.01
    const eye = framing.eyeKm.map((km) => km / KM_PER_UNIT) as Vec3
    steerCamera(camera.orbit, encounterGoal({ eye, look: [look[0], look[1], look[2]], up: framing.up }, distanceUnits), { deltaSeconds: 0, cut: true })
  }

  private status(running: Running, moment: ClockMoment, focus: Craft): string {
    const motion = running.scene.motion(focus)
    // Over the ground's ellipsoid on the climb as in orbit, one measure throughout (apollo11Scene.ts).
    const height = heightOf(motion?.altitudeKm ?? running.scene.ascent()?.heightKm)
    return `${missionClock(moment.get, msg.missions.apollo11.time.day)} · ${height}`
  }

  private arrived(index: number): void {
    if (!this.running || this.running.cut.film) return
    const station = this.running.cut.stations[index]
    this.parts.ui.showStation(index, card(index))
    this.place(station.id)
    this.narrator.read(index, { shuttled: this.running.rate !== 0, paused: this.running.clock.isPaused })
  }

  private borrow(): Running['borrowed'] {
    const { camera, display, lens } = this.parts
    const borrowed = { camera: camera.takeOverForLesson(), display: display.clearForLesson(), maxRadius: camera.orbit.maxRadius, fov: lens.fov }
    camera.setInputEnabled(false)
    camera.setPickEnabled(false)
    camera.orbit.viewLimits = null
    camera.orbit.maxRadius = MAX_TOUR_RADIUS
    lens.lensShift = NO_LENS_SHIFT
    return borrowed
  }

  private giveBack(borrowed: Running['borrowed']): void {
    const { camera, display, lens } = this.parts
    camera.orbit.maxRadius = borrowed.maxRadius
    lens.fov = borrowed.fov ?? VERTICAL_FOV_RADIANS
    lens.lensShift = NO_LENS_SHIFT
    lens.setLessonZoomFloor(null)
    camera.restoreAfterLesson(borrowed.camera)
    display.restoreAfterLesson(borrowed.display)
    camera.setInputEnabled(true)
    camera.setPickEnabled(true)
  }
}

// How far a point (km from the origin) is above the nearest ground: Earth's, or the Moon's at the
// landing site's radius (Tranquility Base lies some 2 km below the Moon's mean radius).
function groundKm(scene: Apollo11Scene, km: Vec3): number {
  const [earth, moon] = [scene.earthKm(), scene.moonKm()]
  const above = (centre: Vec3, radius: number) => Math.hypot(km[0] - centre[0], km[1] - centre[1], km[2] - centre[2]) - radius
  return Math.min(above(earth, 6378), above(moon, SITE_RADIUS_KM))
}

// Where Eagle stood, as the ground round it is built.
function siteOf(scene: Apollo11Scene): Site {
  const site = scene.siteMoonFrameKm()
  if (!site) return { latitude: 0.67416, longitude: 23.47314, radiusKm: 1735.47 }
  const radiusKm = Math.hypot(site[0], site[1], site[2])
  return { latitude: (Math.asin(site[2] / radiusKm) * 180) / Math.PI, longitude: (Math.atan2(site[1], site[0]) * 180) / Math.PI, radiusKm }
}
