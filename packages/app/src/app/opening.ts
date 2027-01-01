import { MainMenu } from '../hud/mainMenu'
import { StartScreen } from '../hud/startScreen'
import type { LearnUi } from '../learn/learnUi'
import type { LessonProgress } from '../learn/lessonProgress'
import { renderThemes } from '../library/themeMenu'
import type { StartStage } from '../start/startStage'
import { requireElement } from './dom'
import type { Tours } from './tours'

// The app opens with the start screen - except for ?tour=off, a still start for links and the
// end-to-end tests, and ?scale=compact, a link to the whole system at the compact scale.
export function startScreenWanted(search: string): boolean {
  const asked = new URLSearchParams(search)
  return asked.get('tour') !== 'off' && !compactWanted(search)
}

export function compactWanted(search: string): boolean {
  return new URLSearchParams(search).get('scale') === 'compact'
}

export interface OpeningParts {
  stage: StartStage
  // Hears when the start stage opens (true) and closes (false).
  stageChanged: ((active: boolean) => void)[]
  tours: Tours
  learnUi: LearnUi
  progress: LessonProgress
  exploreOnOwn: () => void
  // The other menus close.
  closeOthers: () => void
}

// The start screen and the menu, which take turns over the start stage: the menu put away without a
// choice leads back to the start screen, a choice ends the stage. While anything else is going on the
// menu opens over it.
export class Opening {
  private readonly menu: MainMenu
  private readonly screen: StartScreen

  constructor(private readonly parts: OpeningParts) {
    this.menu = createMenu({
      themes: () => this.themes(),
      opening: () => {
        parts.closeOthers()
        this.screen.hide()
      },
      dismissed: () => {
        if (parts.stage.active) this.screen.show({ focus: true })
      },
      exploreOnOwn: () => this.explore(),
      toStart: () => this.open(),
    })
    this.screen = createScreen({ grandTour: () => parts.tours.start('grand'), apollo: () => this.menu.open('apollo'), exploreOnOwn: () => this.explore(), everything: () => this.menu.open() })
    parts.stageChanged.push((active) => this.showStage(active))
  }

  open(): void {
    const { learnUi, tours, stage, closeOthers } = this.parts
    learnUi.explore()
    tours.stopAll()
    this.menu.close()
    closeOthers()
    stage.start()
    this.screen.show()
  }

  private explore(): void {
    const { learnUi, tours, exploreOnOwn } = this.parts
    tours.stopAll()
    learnUi.explore()
    this.menu.close()
    exploreOnOwn()
  }

  private themes(): HTMLElement[] {
    const { learnUi, tours, progress } = this.parts
    return renderThemes({
      status: (lesson) => progress.status(lesson),
      openLesson: (lesson) => {
        this.menu.close()
        tours.stopAll()
        learnUi.openLesson(lesson)
      },
      startTour: (tour) => {
        this.menu.close()
        tours.start(tour)
      },
    })
  }

  private showStage(active: boolean): void {
    document.body.toggleAttribute('data-opening', active)
    if (active) return
    this.screen.hide()
    this.menu.close()
  }
}

function createMenu(actions: ConstructorParameters<typeof MainMenu>[1]): MainMenu {
  return new MainMenu(
    {
      dialog: requireElement('#main-menu'),
      opener: requireElement<HTMLButtonElement>('#start-btn'),
      close: requireElement<HTMLButtonElement>('#menu-close'),
      explore: requireElement<HTMLButtonElement>('#menu-explore'),
      toStart: requireElement<HTMLButtonElement>('#menu-to-start'),
      everything: requireElement<HTMLButtonElement>('#menu-everything'),
      title: requireElement('#menu-title'),
      lead: requireElement('.hud-menu-lead'),
      themes: requireElement('#menu-themes'),
    },
    actions,
  )
}

function createScreen(actions: ConstructorParameters<typeof StartScreen>[1]): StartScreen {
  return new StartScreen(
    {
      screen: requireElement('#start-screen'),
      grand: requireElement<HTMLButtonElement>('#start-grand'),
      apollo: requireElement<HTMLButtonElement>('#start-apollo'),
      explore: requireElement<HTMLButtonElement>('#start-explore'),
      everything: requireElement<HTMLButtonElement>('#start-everything'),
      language: requireElement('#start-language'),
      voice: requireElement('#start-voice'),
    },
    actions,
  )
}
