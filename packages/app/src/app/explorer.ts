import { CameraDirector } from '../camera/cameraDirector'
import { CameraLens } from '../camera/cameraLens'
import { pickTarget, type PickTarget } from '../camera/entityPicking'
import { grandTourRoute } from '../camera/tour/grandTour'
import type { TourRoute } from '../camera/tourController'
import { NarratedTour } from '../narration/narratedTour'
import { setTourTime } from '../camera/tour/tourTime'
import { GrandTourBar } from '../narration/grandTourBar'
import { GrandTourRemote } from '../narration/grandTourRemote'
import type { VoiceSignals } from '../narration/audioClipPlayer'
import type { NarrationManifest } from '../narration/narrationManifest'
import type { Obstacle } from '../camera/input/flightSpeed'
import type { Viewpoint } from '../camera/viewpoint'
import { CameraControls } from '../hud/cameraControls'
import { CameraHint } from '../hud/cameraHint'
import { ControlsOverlay } from '../hud/controlsOverlay'
import type { CameraMode } from '../camera/inputController'
import type { DisplaySettings } from '../hud/displaySettings'
import { COMPACT, REALISTIC, ScaleModeSwitch } from '../hud/scaleModeSwitch'
import { initShuttleVisual } from '../hud/shuttleVisual'
import { TouchFlightPad } from '../hud/touchFlightPad'
import { BodyLabels } from '../labels/bodyLabels'
import type { Vec3 } from '../math/tuples'
import type { OrbitPaths } from '../orbitPaths/orbitPaths'
import type { SceneLayout } from '../scene/sceneLayout'
import { FollowChip } from '../hud/followChip'
import { heliocentricPosition } from '../smallBodies/keplerOrbit'
import { SMALL_BODIES } from '../smallBodies/smallBodyCatalog'
import { SPACECRAFT, spacecraftAuPosition, spacecraftInFlight } from '../spacecraft/spacecraftCatalog'
import { ALL_ENTITIES, type SolarSystemEntity } from '../solarSystem/entities'
import { scaledPosition } from '../solarSystem/sceneScale'
import { ephemerisAt, type Ephemeris } from '../time/ephemeris'
import { SimulationClock } from '../time/simulationClock'
import { TimeControlUI } from '../time/timeControlUI'
import { requireElement } from './dom'

const EARTH = ALL_ENTITIES.find(({ id }) => id === 'earth')!
// From a little above her equator: from higher up one would look at the dark pole all winter.
const EARTH_ELEVATION = (12 * Math.PI) / 180

// What the last frame showed, for picking bodies by clicking on them.
export interface ShownFrame {
  layout: SceneLayout
  viewpoint: Viewpoint
  smallBodies: { id: string; position: Vec3 }[]
}

interface SimulationMoment {
  ephemeris: Ephemeris
  scaleBlend: number
}

// `compact`: opened with ?scale=compact, on the whole system.
// The interactive explorer around the scene: scale switch, clock, camera and its controls, follow chip.
export function createExplorer(canvas: HTMLCanvasElement, display: DisplaySettings, orbitPaths: OrbitPaths, { compact, ...sound }: { narrationManifest: NarrationManifest | null; voice: VoiceSignals; compact: boolean }) {
  const scaleMode = createScaleMode(canvas, compact)
  const clock = new SimulationClock()
  const now = (): SimulationMoment => ({ ephemeris: ephemerisAt(clock.getCurrentDate()), scaleBlend: scaleMode.blend })
  const shown: { frame: ShownFrame | null } = { frame: null }
  const select = (entity: SolarSystemEntity) => selectEntity(entity, camera, display, now())
  const { camera, guide } = createCamera(canvas, {
    tourChanged: (touring) => {
      if (touring) return
      tourBar.detach()
      narration.end()
      narratedTourChanged.forEach((listener) => listener(false))
    },
    pick: (x, y) => pickAt({ canvas, frame: shown.frame }, x, y, select),
    following: (entity) => follow.setFollowing(entity),
  })
  const follow = createFollowChip(camera)
  const lens = createLens(camera, canvas, scaleMode.blend)
  const bodyLabels = new BodyLabels(requireElement('#body-labels'))
  const tour = (route: TourRoute) => startTour(camera, clock, now, route)
  const narration = new NarratedTour(sound.narrationManifest, requireElement, sound.voice)
  const tourBar = new GrandTourBar(requireElement, (stop) => tourStopChanged.forEach((listener) => listener(stop)))
  // The narrator paces the grand tour and hears where it is; started from a click, so it may speak.
  // `stopIndex`: a stop of the route to go straight to (a link into the tour).
  const narratedTour = (stopIndex: number | null = null) => {
    if (camera.isTouring) camera.stopTour()
    const narrator = narration.begin()
    const route = grandTourRoute({ pacing: narrator, listener: narrator })
    scaleMode.jump(REALISTIC)
    tour(route)
    tourBar.attach(createRemote({ narrator, itinerary: route.itinerary, clock }, camera, stopIndex))
    narratedTourChanged.forEach((listener) => listener(true))
  }
  // Who hears when a narrated tour sets off (true) and ends (false), and which stop it is at.
  const [narratedTourChanged, tourStopChanged]: [((flying: boolean) => void)[], ((stop: string | null) => void)[]] = [[(flying) => display.clearForTour(flying)], []]
  return { canvas, display, scaleMode, camera, guide, lens, clock, timeControls: createTimeControls(clock), bodyLabels, orbitPaths, shown, select, beginAtEarth: () => standAtEarth(scaleMode, clock, camera), startNarratedTour: narratedTour, narratedTourChanged, tourStopChanged }
}

// True scale is all but empty from afar: one starts beside Earth, now, and comes back there.
function standAtEarth(scaleMode: ScaleModeSwitch, clock: SimulationClock, camera: CameraDirector): void {
  scaleMode.jump(REALISTIC)
  clock.returnToNow()
  camera.orbit.elevation = EARTH_ELEVATION
  camera.placeAt(EARTH, ephemerisAt(clock.getCurrentDate()), REALISTIC)
}

function createScaleMode(canvas: HTMLCanvasElement, compact: boolean): ScaleModeSwitch {
  const buttons = { realistic: requireElement<HTMLButtonElement>('#scale-mode-realistic-btn'), compact: requireElement<HTMLButtonElement>('#scale-mode-compact-btn') }
  return new ScaleModeSwitch(canvas, buttons, compact ? COMPACT : REALISTIC)
}

interface CameraWiring {
  tourChanged(touring: boolean): void
  pick(x: number, y: number): void
  following(entity: SolarSystemEntity | null): void
}

// The orbit camera's zoom floor and projection, its lens shift known to the input, so a zoom lands
// under the pointer in a lesson too.
function createLens(camera: CameraDirector, canvas: HTMLCanvasElement, scaleBlend: number): CameraLens {
  const lens = new CameraLens(camera.orbit, canvas)
  camera.setLensSource(() => lens)
  lens.applyZoomFloor(scaleBlend)
  return lens
}

// The controls overlay, which More's "Show the controls" also shows.
function createControlsOverlay(scene: HTMLElement, touch: boolean, mode: () => CameraMode): ControlsOverlay {
  const overlay = new ControlsOverlay({ scene, overlay: requireElement('#controls-overlay'), body: requireElement('#controls-body'), close: requireElement<HTMLButtonElement>('#controls-close') }, touch)
  requireElement('#controls-help').addEventListener('click', () => overlay.showPinned(mode()))
  return overlay
}

// The camera with the bar's camera switch, its controls overlay, the speed readout, and the
// touch-screen flight pad.
function createCamera(canvas: HTMLCanvasElement, wiring: CameraWiring): { camera: CameraDirector; guide: ControlsOverlay } {
  const touch = TouchFlightPad.wanted()
  const hint = new CameraHint(requireElement('#camera-hint'))
  const guide = createControlsOverlay(canvas, touch, () => camera.mode)
  const pad = new TouchFlightPad({
    pad: requireElement('#touch-flight-pad'),
    stick: requireElement('#touch-flight-stick'),
    knob: requireElement('#touch-flight-knob'),
    forward: requireElement('#touch-flight-forward'),
    back: requireElement('#touch-flight-back'),
    rollLeft: requireElement('#touch-flight-roll-left'),
    rollRight: requireElement('#touch-flight-roll-right'),
    boost: requireElement('#touch-flight-boost'),
  })
  // The keys show when the user switches mode, not when a lesson or tour takes the camera over.
  const controls = new CameraControls({ canvas, modeButton: requireElement('#camera-mode-btn') }, (mode) => guide.show(mode))
  const camera = new CameraDirector(canvas, {
    onModeChange: (mode) => {
      controls.showMode(mode)
      pad.setVisible(mode === 'fly' && touch)
    },
    onTourChange: (touring) => {
      // Control is back, in free flight: its keys.
      if (!touring) guide.show(camera.mode)
      wiring.tourChanged(touring)
    },
    onFollowChange: (entity) => {
      if (entity) canvas.dataset.followingId = entity.id
      else delete canvas.dataset.followingId
      wiring.following(entity)
    },
    onPick: (x, y) => wiring.pick(x, y),
    onSpeedLevelChange: (level) => hint.showSpeedLevel(level),
  })
  camera.setTouchFlightCommand(() => pad.command())
  controls.bind(camera)
  return { camera, guide }
}

// Flies to the entity and follows it - showing the comets or the asteroids first, if the body is
// one of those and they are switched off.
function selectEntity(entity: SolarSystemEntity, camera: CameraDirector, display: DisplaySettings, moment: SimulationMoment): void {
  if (entity.kind === 'comet') display.comets.set(true)
  if (entity.kind === 'dwarfPlanet' || entity.kind === 'asteroid') display.asteroids.set(true)
  camera.followEntity(entity, moment.ephemeris, moment.scaleBlend)
}

// A double click or double tap on a body flies there, as picking it in the search does.
function pickAt({ canvas, frame }: { canvas: HTMLCanvasElement; frame: ShownFrame | null }, x: number, y: number, select: (entity: SolarSystemEntity) => void): void {
  if (!frame) return
  const bounds = canvas.getBoundingClientRect()
  const id = pickTarget({ x: x - bounds.left, y: y - bounds.top }, pickTargets(frame), frame.viewpoint)
  const entity = id ? ALL_ENTITIES.find((candidate) => candidate.id === id) : undefined
  if (entity) select(entity)
}

function pickTargets({ layout, smallBodies }: ShownFrame): PickTarget[] {
  return [
    { id: 'sun', position: layout.sun.position, radius: layout.sun.radius },
    ...[...layout.planets, ...layout.moons].map((pose) => ({ id: pose.definition.id, position: pose.position, radius: pose.radius })),
    ...smallBodies.map((body) => ({ ...body, radius: 0 })),
  ]
}

// The Sun, planets and moons as free flight sees them: things to slow down near and not fly into.
export function obstaclesIn(layout: SceneLayout): Obstacle[] {
  return [layout.sun, ...layout.planets, ...layout.moons].map((pose) => ({ position: pose.position, radius: pose.radius }))
}

// Where the comets and minor planets are, if they are shown, and the spacecraft on their way (for
// their labels and picking).
export function shownSmallBodies(display: DisplaySettings, ephemeris: Ephemeris, scaleBlend: number): { id: string; position: Vec3 }[] {
  const bodies = SMALL_BODIES.filter((body) => (body.kind === 'comet' ? display.comets.on : display.asteroids.on)).map((body) => ({
    id: body.id,
    position: scaledPosition(heliocentricPosition(body.orbit, ephemeris.daysSinceEpoch), scaleBlend),
  }))
  const day = ephemeris.daysSinceEpoch
  const craft = SPACECRAFT.filter((entry) => spacecraftInFlight(entry.id, day)).map((entry) => ({ id: entry.id, position: scaledPosition(spacecraftAuPosition(entry.id, day)!, scaleBlend) }))
  return [...bodies, ...craft]
}

// The bar's hold on the grand tour, going straight to a stop if one is asked for.
function createRemote(parts: Omit<ConstructorParameters<typeof GrandTourRemote>[0], 'tour'>, camera: CameraDirector, stopIndex: number | null): GrandTourRemote {
  const remote = new GrandTourRemote({ ...parts, tour: { redirect: () => camera.redirectTour(), setPaused: (paused) => camera.setTourPaused(paused) } })
  if (stopIndex !== null && stopIndex > 0) remote.goTo(stopIndex)
  return remote
}

function startTour(camera: CameraDirector, clock: SimulationClock, now: () => SimulationMoment, route: TourRoute): void {
  if (camera.isTouring) return
  setTourTime(clock)
  const { ephemeris, scaleBlend } = now()
  camera.startTour(ephemeris, scaleBlend, route)
}

function createFollowChip(camera: CameraDirector): FollowChip {
  return new FollowChip(
    { chip: requireElement('#follow-indicator'), label: requireElement('#follow-indicator-label'), stopButton: requireElement('#follow-stop-button') },
    () => camera.stopFollowing(),
  )
}

function createTimeControls(clock: SimulationClock): TimeControlUI {
  const shuttleSlider = requireElement<HTMLInputElement>('#time-shuttle')
  initShuttleVisual(shuttleSlider, requireElement('#time-shuttle-fill'))
  return new TimeControlUI(clock, {
    playPauseButton: requireElement('#time-play-pause'),
    reverseButton: requireElement('#time-reverse'),
    presetSelect: requireElement('#time-preset-select'),
    shuttleSlider,
    dateDisplay: requireElement('#time-display'),
  })
}
