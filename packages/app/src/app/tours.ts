import type { LearnUi } from '../learn/learnUi'
import type { MissionNarration } from '../missions/missionNarration'
import { MissionTourSession } from '../missions/missionTourSession'
import { MissionTourUi } from '../missions/missionTourUi'
import { TourShuttle } from '../missions/tourShuttle'
import { Apollo11TourSession } from '../missions/apollo11/apollo11TourSession'
import type { BodySharpener } from '../bodies/bodyRenderer'
import type { ModelContext } from '../spacecraft/modelRenderer'
import type { TourId } from '../tours/tourLibrary'
import { VoyagerLabels } from '../learn/voyager/voyagerLabels'
import type { StartStage } from '../start/startStage'
import { requireElement } from './dom'
import type { createExplorer } from './explorer'

type Explorer = ReturnType<typeof createExplorer>

export interface MissionTours {
  session: MissionTourSession
  apollo11: Apollo11TourSession
  // Who hears when a mission tour starts (true) and ends (false).
  activeChanged: ((active: boolean) => void)[]
}

// The mission tours (Voyager 1 and 2): their session, with the camera and display it borrows.
export function createMissionTours(explorer: Explorer, gpu: { device: GPUDevice; linePipeline: GPURenderPipeline; models: ModelContext; bodies: BodySharpener }, narration: MissionNarration): MissionTours {
  const activeChanged: ((active: boolean) => void)[] = []
  const ui = new MissionTourUi(requireElement)
  const apollo11 = new Apollo11TourSession({
    camera: explorer.camera,
    lens: explorer.lens,
    display: explorer.display,
    gpu,
    ui,
    shuttle: new TourShuttle(requireElement),
    soundToggle: requireElement<HTMLInputElement>('#mission-sound-toggle'),
    narration,
    activeChanged: (active) => activeChanged.forEach((listener) => listener(active)),
  })
  const session = new MissionTourSession({
    camera: explorer.camera,
    lens: explorer.lens,
    display: explorer.display,
    gpu,
    ui,
    narration,
    labels: new VoyagerLabels(requireElement('#mission-labels'), null),
    activeChanged: (active) => activeChanged.forEach((listener) => listener(active)),
  })
  return { session, apollo11, activeChanged }
}

export interface Tours {
  // `partIndex`: a stop or station to start at (a link into the tour).
  start: (tour: TourId, partIndex?: number | null) => void
  // Ends whichever tour flies, and the start screen.
  stopAll: () => void
}

// The narrated grand tour and the mission tours. Starting one ends the other, and a lesson.
export function createTours(explorer: Explorer, { learnUi, missions, stage }: { learnUi: LearnUi; missions: MissionTours; stage: StartStage }): Tours {
  const stopAll = () => {
    stage.stop()
    explorer.camera.stopTour()
    missions.session.stop()
    missions.apollo11.stop()
  }
  const start = (tour: TourId, partIndex: number | null = null) => {
    learnUi.explore()
    stopAll()
    if (tour === 'grand') explorer.startNarratedTour(partIndex)
    else if (tour === 'apollo11' || tour === 'apollo11Film') void missions.apollo11.start(partIndex, tour === 'apollo11Film')
    else void missions.session.start(tour, partIndex)
  }
  return { start, stopAll }
}
