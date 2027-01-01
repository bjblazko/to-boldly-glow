import { vec3 } from 'gl-matrix'
import type { CameraDirector, CameraSnapshot } from '../camera/cameraDirector'
import type { CameraLens } from '../camera/cameraLens'
import { COMPACT_MIN_ORBIT_RADIUS } from '../camera/orbitCamera'
import { NO_LENS_SHIFT, type Viewpoint } from '../camera/viewpoint'
import type { DisplaySettings, LessonDisplaySnapshot } from '../hud/displaySettings'
import { LineStrip } from '../lines/lineStrip'
import type { Rgba } from '../math/tuples'
import { generateOrbitPathPositions } from '../orbitPaths/orbitPath'
import type { SceneLayout } from '../scene/sceneLayout'
import type { ScenePlayer } from '../scene/scenePlayers'
import { PLANETS } from '../solarSystem/bodies'
import { ephemerisAt } from '../time/ephemeris'
import { COMPACT, DAYS_A_SECOND, START_FOV, startDistance, startLayout } from './startSystem'

const DAY_MS = 86_400_000
const LINE_COLOR: Rgba = [0.1, 0.24, 0.36, 1]
const ELEVATION = (15 * Math.PI) / 180
// It looks a little below the Sun, so that Neptune's near side stays clear of the text and the button.
const BELOW_SUN = 16
// The camera drifts round very slowly (radians a second).
const DRIFT = 0.006

interface Running {
  camera: CameraSnapshot
  display: LessonDisplaySnapshot
  fov: number
  // Real seconds since it opened, and the day it opened on.
  seconds: number
  openedAt: number
}

export interface StartStageParts {
  camera: CameraDirector
  lens: CameraLens
  display: DisplaySettings
  gpu: { device: GPUDevice; linePipeline: GPURenderPipeline }
  canvas: HTMLCanvasElement
  // Whoever asks for less motion sees it stand still.
  still: () => boolean
  activeChanged: (active: boolean) => void
}

// The start screen's scene: the whole solar system obliquely from above, its planets on their way.
// Like a lesson it borrows the camera and stages a scene of its own; exploring's clock and scale
// know nothing of it.
export class StartStage implements ScenePlayer {
  private running: Running | null = null
  private lines: LineStrip[] | null = null

  constructor(private readonly parts: StartStageParts) {}

  get active(): boolean {
    return this.running !== null
  }

  start(): void {
    if (this.running) return
    const { camera, display, lens } = this.parts
    this.running = { camera: camera.takeOverForLesson(), display: display.clearForLesson(), fov: lens.fov, seconds: 0, openedAt: Date.now() }
    camera.setInputEnabled(false)
    camera.setPickEnabled(false)
    lens.setLessonZoomFloor(COMPACT_MIN_ORBIT_RADIUS)
    lens.lensShift = NO_LENS_SHIFT
    lens.fov = START_FOV
    this.lines ??= this.orbits()
    this.look(this.running)
    this.parts.activeChanged(true)
  }

  stop(): void {
    if (!this.running) return
    const { camera, display, lens } = this.parts
    const borrowed = this.running
    this.running = null
    lens.setLessonZoomFloor(null)
    lens.fov = borrowed.fov
    camera.restoreAfterLesson(borrowed.camera)
    display.restoreAfterLesson(borrowed.display)
    camera.setInputEnabled(true)
    camera.setPickEnabled(true)
    this.parts.activeChanged(false)
  }

  update(deltaSeconds: number): void {
    if (!this.running) return
    if (!this.parts.still()) this.running.seconds += deltaSeconds
    this.look(this.running)
  }

  layout(): SceneLayout | null {
    if (!this.running) return null
    const { seconds, openedAt } = this.running
    return startLayout(ephemerisAt(new Date(openedAt + seconds * DAYS_A_SECOND * DAY_MS)), seconds)
  }

  updateOverlays(_layout: SceneLayout, viewpoint: Viewpoint): void {
    if (this.running) for (const line of this.lines ?? []) line.setStyle(viewpoint.viewProjection, LINE_COLOR)
  }

  drawBehindBodies(): void {}

  drawInFrontOfBodies(): void {}

  drawOverlays(pass: GPURenderPassEncoder): void {
    if (this.running) for (const line of this.lines ?? []) line.draw(pass)
  }

  private look({ seconds }: Running): void {
    const { camera, canvas } = this.parts
    const { orbit } = camera
    vec3.set(orbit.target, 0, 0, -BELOW_SUN)
    vec3.set(orbit.upAxis, 0, 0, 1)
    orbit.radius = startDistance(canvas.width / canvas.height)
    orbit.elevation = ELEVATION
    orbit.azimuth = seconds * DRIFT
  }

  private orbits(): LineStrip[] {
    const { device, linePipeline } = this.parts.gpu
    return PLANETS.map((planet) => LineStrip.create(device, linePipeline, `${planet.id} start orbit`, generateOrbitPathPositions(planet, COMPACT)))
  }
}
