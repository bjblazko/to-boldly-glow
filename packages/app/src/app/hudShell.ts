import { AboutDialog } from '../about/aboutDialog'
import type { BarContext, BarContextView } from '../hud/barContext'
import { CommandPalette } from '../hud/commandPalette'
import type { DockUI } from '../hud/dockUI'
import { InterfaceVisibility } from '../hud/interfaceVisibility'
import { bindLanguageSwitch } from '../hud/languageSwitch'
import { bindSettingsTabs, SettingsPanel } from '../hud/settingsPanel'
import { msg } from '../i18n/i18n'
import type { LearnUi } from '../learn/learnUi'
import type { LessonProgress } from '../learn/lessonProgress'
import { bindVoiceSwitch } from '../narration/narratorVoice'
import type { StartStage } from '../start/startStage'
import { requireElement } from './dom'
import type { createExplorer } from './explorer'
import { gatherPaletteItems } from './paletteItems'
import { Opening, startScreenWanted } from './opening'
import { parseDeepLink, resolveDeepLink } from './deepLink'
import type { Tours } from './tours'

type Explorer = ReturnType<typeof createExplorer>

export interface HudParts {
  learnUi: LearnUi
  progress: LessonProgress
  dock: DockUI
  tours: Tours
  stage: StartStage
  stageChanged: ((active: boolean) => void)[]
  bar: BarContextView
}

// Everything around the bar: the start screen and the menu with the tours and lessons, Leave, More
// (settings, About, the controls, hiding the interface), the beta chip and the search-everything
// palette. Returns what comes before the first frame: the lesson or tour linked to, or the start screen.
export function createHud(explorer: Explorer, parts: HudParts): { firstFrame: () => void } {
  const more = createMore()
  const ui = new InterfaceVisibility(document.body, { hide: requireElement('#hide-ui-btn'), show: requireElement('#show-ui-btn'), returnFocus: requireElement('#settings-btn') })
  const about = createAbout()
  const opening = openingOf(explorer, parts, () => more.setOpen(false))
  bindLeave(parts)
  // Choosing something in More closes it.
  for (const id of ['#controls-help', '#about-btn', '#hide-ui-btn']) requireElement(id).addEventListener('click', () => more.setOpen(false))
  requireElement('#beta-chip').addEventListener('click', () => about.open())
  explorer.canvas.addEventListener('pointerdown', () => parts.dock.closeActivePanel())
  createPalette(explorer, parts, { hideInterface: () => ui.hide(), showAbout: () => about.open() })
  // A link into a lesson or a tour opens it - on arrival, and when the address changes later.
  const followLink = (): boolean => {
    const link = parseDeepLink(window.location.hash)
    const target = link && resolveDeepLink(link)
    if (!target) return false
    if (target.kind === 'lesson') {
      parts.tours.stopAll()
      parts.learnUi.openLessonAt(target.lesson, target.chapterIndex)
    } else parts.tours.start(target.tour, target.partIndex)
    return true
  }
  window.addEventListener('hashchange', followLink)
  return {
    firstFrame: () => {
      if (!followLink() && startScreenWanted(window.location.search)) opening.open()
    },
  }
}

// The start screen and the menu.
function openingOf(explorer: Explorer, { stage, stageChanged, learnUi, progress, dock, tours }: HudParts, closeMore: () => void): Opening {
  return new Opening({
    stage,
    stageChanged,
    learnUi,
    progress,
    tours,
    exploreOnOwn: () => {
      explorer.beginAtEarth()
      explorer.display.orbitPaths.set(true)
      explorer.display.bodyLabels.set(true)
    },
    closeOthers: () => {
      dock.closeActivePanel()
      closeMore()
    },
  })
}

// The bar's Leave: out of the lesson, or the end of the tour - its label says which.
function bindLeave({ learnUi, tours, bar }: HudParts): void {
  const label = requireElement('#leave-label')
  const labels: Record<BarContext, string> = { explore: '', lesson: msg.ui.bar.leave, mission: msg.ui.bar.endTour, tour: msg.ui.bar.endTour }
  bar.onChange((context) => (label.textContent = labels[context]))
  requireElement('#leave-btn').addEventListener('click', () => {
    if (bar.current === 'lesson') learnUi.explore()
    else tours.stopAll()
  })
}

// More: the settings in tabs (language, graphics, narrator and music), and below them the controls,
// About and hiding the interface.
function createMore(): SettingsPanel {
  const panel = new SettingsPanel(requireElement('#settings-panel'), requireElement('#settings-btn'), requireElement('#settings-close'))
  bindSettingsTabs(requireElement('#settings-tabs'))
  bindLanguageSwitch(requireElement('#language-switch'))
  bindVoiceSwitch(requireElement('#settings-voice'))
  return panel
}

function createAbout(): AboutDialog {
  return new AboutDialog(requireElement<HTMLDialogElement>('#about-dialog'), {
    openButton: requireElement('#about-btn'),
    closeButton: requireElement('#about-close'),
    credits: requireElement('#about-credits'),
    version: requireElement('#about-version'),
    controls: requireElement('#about-controls'),
  })
}

function createPalette(explorer: Explorer, { learnUi, tours }: HudParts, app: { hideInterface(): void; showAbout(): void }): CommandPalette {
  const elements = {
    dialog: requireElement('#command-palette'),
    input: requireElement<HTMLInputElement>('#palette-input'),
    results: requireElement('#palette-results'),
    openButton: requireElement<HTMLButtonElement>('#search-btn'),
  }
  const actions = {
    goTo: (entity: Parameters<Explorer['select']>[0]) => {
      tours.stopAll()
      learnUi.explore()
      explorer.select(entity)
    },
    openLesson: (lesson: Parameters<LearnUi['openLesson']>[0]) => {
      tours.stopAll()
      learnUi.openLesson(lesson)
    },
    startTour: tours.start,
    ...app,
  }
  return new CommandPalette(elements, () => gatherPaletteItems(actions))
}
