import { msg } from '../i18n/i18n'
import type { Lesson } from '../learn/lessonTypes'
import type { TourId } from '../tours/tourLibrary'
import type { EntryKey } from './catalog'
import { MODEL_OF, THEMES, wayOf, type Model, type Theme, type Way } from './themes'

export interface ThemeMenuActions {
  // Where the learner left a lesson ('' for not begun).
  status(lesson: Lesson): string
  openLesson(lesson: Lesson): void
  startTour(tour: TourId): void
}

// The menu's subjects: each its model, and beside it a button for every way into it - tour, film and
// lesson in their colours, with what to expect of them.
export function renderThemes(actions: ThemeMenuActions): HTMLElement[] {
  return THEMES.map((theme) => renderTheme(theme, actions))
}

function renderTheme({ id, model, ways, models }: Theme, actions: ThemeMenuActions): HTMLElement {
  const section = element('section', 'hud-theme')
  section.dataset.theme = id
  const title = element('h3', 'hud-theme-title', msg.library.themes[id])
  title.id = `theme-${id}`
  section.setAttribute('aria-labelledby', title.id)
  const list = element('div', 'hud-ways')
  list.append(...ways.map((key) => wayButton(wayOf(key), actions)))
  const body = element('div', 'hud-theme-body')
  body.append(title, list)
  if (models.length > 0) body.append(modelRow(models, actions))
  section.append(picture(model, 'hud-theme-model'), body)
  return section
}

function wayButton(way: Way, actions: ThemeMenuActions): HTMLButtonElement {
  const button = pickButton(way, 'hud-way', actions)
  button.dataset.kind = way.entry.kind
  const status = statusOf(way, actions)
  const time = element('span', 'hud-way-time', status || way.time)
  if (status) time.classList.add('is-begun')
  button.append(element('span', 'hud-way-label', way.label), element('span', 'hud-way-text', way.text), time)
  return button
}

// The craft to look at by themselves, each a lesson of its own.
function modelRow(models: EntryKey[], actions: ThemeMenuActions): HTMLElement {
  const row = element('div', 'hud-models')
  row.append(element('span', 'hud-models-label', msg.library.upClose))
  for (const key of models) {
    const way = wayOf(key)
    const button = pickButton(way, 'hud-model', actions)
    const text = element('span', 'hud-model-text', way.text)
    const status = statusOf(way, actions)
    if (status) text.append(element('span', 'hud-way-time is-begun', status))
    const model = MODEL_OF[key]
    button.append(model ? picture(model, 'hud-model-picture') : '', text)
    row.append(button)
  }
  return row
}

function statusOf({ entry }: Way, actions: ThemeMenuActions): string {
  return 'lesson' in entry ? actions.status(entry.lesson) : ''
}

function pickButton({ entry }: Way, className: string, actions: ThemeMenuActions): HTMLButtonElement {
  const button = Object.assign(element('button', className), { type: 'button' as const })
  if ('lesson' in entry) button.dataset.lessonId = entry.lesson.id
  else button.dataset.tourId = entry.tour
  button.addEventListener('click', () => ('lesson' in entry ? actions.openLesson(entry.lesson) : actions.startTour(entry.tour)))
  return button
}

function picture(model: Model, className: string): HTMLElement {
  return Object.assign(element('img', className), { src: `images/menu/${model}.webp`, alt: '', width: 480, height: 360 })
}

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text = ''): HTMLElementTagNameMap[K] {
  return Object.assign(document.createElement(tag), { className, textContent: text })
}
