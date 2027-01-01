import { bindLanguageSwitch } from './languageSwitch'
import { bindVoiceSwitch } from '../narration/narratorVoice'

export interface StartScreenElements {
  screen: HTMLElement
  grand: HTMLButtonElement
  apollo: HTMLButtonElement
  explore: HTMLButtonElement
  everything: HTMLButtonElement
  language: HTMLElement
  voice: HTMLElement
}

export interface StartScreenActions {
  // The narrated grand tour - started by a click, which lets the browser play its voice.
  grandTour(): void
  // The menu, at Apollo 11: tour, film and lesson side by side.
  apollo(): void
  exploreOnOwn(): void
  everything(): void
}

// What the app opens with, over the start stage: the logo, an invitation to the grand tour, and the
// smaller ways in. The scene behind it runs on its own (start/startStage.ts).
export class StartScreen {
  constructor(
    private readonly elements: StartScreenElements,
    actions: StartScreenActions,
  ) {
    bindLanguageSwitch(elements.language)
    bindVoiceSwitch(elements.voice)
    elements.grand.addEventListener('click', () => actions.grandTour())
    elements.apollo.addEventListener('click', () => actions.apollo())
    elements.explore.addEventListener('click', () => actions.exploreOnOwn())
    elements.everything.addEventListener('click', () => actions.everything())
  }

  show({ focus = false } = {}): void {
    this.elements.screen.hidden = false
    if (focus) this.elements.grand.focus({ preventScroll: true })
  }

  hide(): void {
    this.elements.screen.hidden = true
  }
}
