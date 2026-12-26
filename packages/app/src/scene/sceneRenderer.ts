import { NO_FILM_LOOK } from '../bloom/filmLook'
import { Shutter, type ShutterStep } from '../bloom/shutter'
import type { Viewpoint } from '../camera/viewpoint'
import type { BodyRenderer } from '../bodies/bodyRenderer'
import type { AtmosphereShells } from '../atmosphereShell/atmosphereShell'
import type { Aurora } from '../earthAurora/aurora'
import type { CloudLayer } from '../earthClouds/cloudLayer'
import type { DisplaySettings } from '../hud/displaySettings'
import type { LensFlare } from '../lensFlare/lensFlare'
import type { ScenePlayer } from './scenePlayers'
import type { OrbitPaths, ShownOrbits } from '../orbitPaths/orbitPaths'
import type { SaturnRing } from '../saturnRing/saturnRing'
import type { SkyBackdrop } from '../sky/skyBackdrop'
import type { AsteroidBelt, OrbitClock } from '../smallBodies/asteroidBelt'
import type { CometRenderer } from '../smallBodies/cometRenderer'
import type { Starfield } from '../starfield/starfield'
import type { SunCorona } from '../sunCorona/sunCorona'
import type { SceneLayout } from './sceneLayout'
import type { SceneTargets } from './sceneTargets'

// Pushes the Sun's own color past the bloom pass's brightness threshold (see bloom/bloomShaders.ts);
// texture samples are clamped to [0, 1], so without it the Sun could never bloom.
const SUN_BLOOM_BRIGHTNESS = 4.0

export interface SceneParts {
  sky: SkyBackdrop
  starfield: Starfield
  bodies: BodyRenderer
  corona: SunCorona
  saturnRing: SaturnRing
  atmosphereShells: AtmosphereShells
  clouds: CloudLayer
  aurora: Aurora
  asteroids: AsteroidBelt
  comets: CometRenderer
  orbitPaths: OrbitPaths
  lensFlare: LensFlare
  // The lesson or mission tour staging its own scene, if one runs.
  players: ScenePlayer
}

export interface SceneFrame {
  layout: SceneLayout
  viewpoint: Viewpoint
  nowSeconds: number
  // Where the small bodies are: they move on their own orbits, outside the scene layout.
  clock: OrbitClock
}

// Renders one frame of the scene: every feature writes its uniforms for this frame's layout and
// viewpoint, then draws in an order the depth buffer and blending depend on.
export class SceneRenderer {
  private readonly shutter = new Shutter()

  constructor(
    private readonly device: GPUDevice,
    private readonly targets: SceneTargets,
    private readonly parts: SceneParts,
    private readonly settings: { display: DisplaySettings; linePipeline: GPURenderPipeline },
  ) {}

  // A frame; shot as film where the scene wants it (24 pictures a second, each the mean of the frames
  // drawn while its shutter was open - none drawn while it is closed).
  render(frame: SceneFrame): void {
    const step = this.shutterStep(frame.nowSeconds)
    if (!step.expose && !step.show) return
    const encoder = this.device.createCommandEncoder({ label: 'frame encoder' })
    if (step.expose) this.drawScene(encoder, frame)
    if (step.show) this.present(encoder, frame, step.film)
    if (step.film && step.expose) this.targets.expose(encoder, step.weight)
    this.device.queue.submit([encoder.finish()])
  }

  // Without film every frame drawn and shown at once.
  private shutterStep(nowSeconds: number): ShutterStep & { film: boolean } {
    const fps = this.targets.bloomSupported ? this.parts.players.shutter?.() : null
    if (fps) return { ...this.shutter.step(nowSeconds, fps), film: true }
    this.shutter.reset()
    return { expose: true, weight: 1, show: true, film: false }
  }

  private present(encoder: GPUCommandEncoder, { viewpoint, nowSeconds }: SceneFrame, exposed: boolean): void {
    // The projection's [5] is 1 / tan(half the vertical field of view).
    const camera = { projection: viewpoint.projection, focalPixels: (viewpoint.pixels.height / 2) * viewpoint.projection[5] }
    this.targets.present(encoder, { look: this.parts.players.filmLook?.() ?? NO_FILM_LOOK, seed: nowSeconds, camera, exposed })
  }

  private drawScene(encoder: GPUCommandEncoder, frame: SceneFrame): void {
    this.update(frame)
    if (this.settings.display.asteroids.on) this.parts.asteroids.placeOnOrbits(encoder)
    this.parts.players.encodeBeforeScene?.(encoder)
    const soft = this.parts.players.drawsSoft?.() ?? false
    const pass = this.targets.beginScenePass(encoder, soft)
    this.draw(pass, frame.layout)
    pass.end()
    if (soft) this.drawSoft(encoder)
    this.drawCameraEffects(encoder)
  }

  private drawSoft(encoder: GPUCommandEncoder): void {
    const pass = this.targets.beginSoftPass(encoder)
    this.parts.players.drawSoft?.(pass, this.targets.depthView())
    pass.end()
  }

  private update(frame: SceneFrame): void {
    const { layout, viewpoint, nowSeconds } = frame
    const { display } = this.settings
    const { bodies, saturnRing, atmosphereShells, clouds, orbitPaths, lensFlare, players } = this.parts
    this.updateBackdrop(viewpoint)
    const sunBrightness = this.targets.bloomSupported && display.bloom.on ? SUN_BLOOM_BRIGHTNESS : 1
    bodies.update(layout, viewpoint, { sunBrightness, timeSeconds: nowSeconds, daysSinceEpoch: frame.clock.daysSinceEpoch, clouds: display.clouds.on })
    this.parts.corona.update(layout, viewpoint, sunBrightness)
    this.updateSmallBodies(frame)
    saturnRing.update(layout, viewpoint)
    if (display.clouds.on) clouds.update(layout, viewpoint, nowSeconds)
    atmosphereShells.update(layout, viewpoint)
    this.parts.aurora.update(layout, viewpoint, nowSeconds)
    if (display.orbitPaths.on || display.smallBodyOrbits.on) orbitPaths.update(viewpoint)
    players.updateOverlays(layout, viewpoint, { nowSeconds, sunBrightness })
    if (display.flares.on) lensFlare.update(layout, viewpoint)
  }

  private updateBackdrop(viewpoint: Viewpoint): void {
    const { display } = this.settings
    if (display.milkyWay.on) this.parts.sky.update(viewpoint)
    if (display.starfield.on) this.parts.starfield.update(viewpoint)
  }

  private updateSmallBodies({ viewpoint, nowSeconds, clock }: SceneFrame): void {
    const { display } = this.settings
    if (display.asteroids.on) this.parts.asteroids.update(viewpoint, clock)
    if (display.comets.on) this.parts.comets.update(viewpoint, clock, nowSeconds)
  }

  private draw(pass: GPURenderPassEncoder, layout: SceneLayout): void {
    const { display, linePipeline } = this.settings
    const { bodies, saturnRing, atmosphereShells, clouds, orbitPaths, players } = this.parts
    this.drawBackdrop(pass)
    players.drawBehindBodies(pass)
    bodies.draw(pass, layout)
    // Everything after the opaque spheres is depth-tested against them without hiding anything.
    this.parts.corona.draw(pass)
    this.drawSmallBodies(pass)
    saturnRing.draw(pass, layout)
    if (display.clouds.on) clouds.draw(pass, layout)
    atmosphereShells.draw(pass, layout)
    this.parts.aurora.draw(pass, layout)
    players.drawInFrontOfBodies(pass)
    pass.setPipeline(linePipeline)
    orbitPaths.draw(pass, this.shownOrbits())
    players.drawOverlays(pass)
  }

  // A small body's orbit shows only along with the body itself.
  private shownOrbits(): ShownOrbits {
    const { orbitPaths, smallBodyOrbits, comets, asteroids } = this.settings.display
    return { planets: orbitPaths.on, comets: smallBodyOrbits.on && comets.on, minorPlanets: smallBodyOrbits.on && asteroids.on }
  }

  // The sky and its stars first: they have no depth test, so everything drawn later paints over them.
  private drawBackdrop(pass: GPURenderPassEncoder): void {
    const { display } = this.settings
    if (display.milkyWay.on) this.parts.sky.draw(pass)
    if (display.starfield.on) this.parts.starfield.draw(pass)
  }

  private drawSmallBodies(pass: GPURenderPassEncoder): void {
    const { display } = this.settings
    if (display.asteroids.on) this.parts.asteroids.draw(pass)
    if (display.comets.on) this.parts.comets.draw(pass)
  }

  // The lens flare happens inside the camera, so it lies over everything in the picture.
  private drawCameraEffects(encoder: GPUCommandEncoder): void {
    const { lensFlare } = this.parts
    if (!this.settings.display.flares.on || !lensFlare.isVisible) return
    const pass = this.targets.beginCameraEffectsPass(encoder)
    lensFlare.draw(pass)
    pass.end()
  }
}
