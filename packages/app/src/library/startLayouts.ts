import { msg } from '../i18n/i18n'
import type { Lesson } from '../learn/lessonTypes'
import { apolloCard, type TourId } from '../tours/tourLibrary'
import { entriesOf, type Entry } from './catalog'
import { pictogram } from './pictograms'
import { journeyStages, subjectShelves } from './startShelves'
import type { StartLayout } from './startLayout'

export interface LayoutContext {
  // The search box's text, lower case ('' for all).
  query: string
  // Where the learner left a lesson ('' for not begun, msg.ui.lesson.done for done).
  status(lesson: Lesson): string
  openLesson(lesson: Lesson): void
  startTour(tour: TourId): void
}

// The start page's tours and lessons laid out by subject or as a journey (the classic layout is
// LessonLibrary's and the tour cards' own).
export function renderLayout(layout: Exclude<StartLayout, 'classic'>, context: LayoutContext): HTMLElement[] {
  const shelves = (layout === 'journey' ? journeyStages() : subjectShelves())
    .map((shelf) => ({ title: shelf.title, entries: entriesOf(shelf.keys).filter((entry) => matches(entry, context.query)) }))
    .filter((shelf) => shelf.entries.length > 0)
  if (shelves.length === 0) return [Object.assign(document.createElement('p'), { className: 'hud-library-empty', textContent: msg.library.noMatch })]
  const next = layout === 'journey' ? nextStep(shelves, context) : null
  let step = 0
  return shelves.map((shelf) => {
    const cards = shelf.entries.map((entry) => card(entry, context, layout === 'journey' ? ++step : null, entry === next))
    return shelfOf(shelf.title, cards, layout)
  })
}

// The journey's next step: its first lesson not yet done.
function nextStep(shelves: { entries: Entry[] }[], context: LayoutContext): Entry | null {
  return shelves.flatMap((shelf) => shelf.entries).find((entry) => 'lesson' in entry && context.status(entry.lesson) !== msg.ui.lesson.done) ?? null
}

function shelfOf(title: string, cards: HTMLElement[], layout: StartLayout): HTMLElement {
  const shelf = Object.assign(document.createElement('section'), { className: `hud-library-shelf hud-shelf-${layout}` })
  const list = Object.assign(document.createElement('div'), { className: 'hud-library-cards' })
  list.append(...cards)
  shelf.append(Object.assign(document.createElement('h3'), { className: 'hud-group-title', textContent: title }), list)
  return shelf
}

function card(entry: Entry, context: LayoutContext, step: number | null, next: boolean): HTMLElement {
  const element = 'tour' in entry && entry.tour === 'apollo11' ? apolloCard((tour) => context.startTour(tour)) : entryCard(entry, context)
  if (step !== null) element.prepend(Object.assign(document.createElement('span'), { className: 'hud-step', textContent: String(step) }))
  if (next) {
    element.classList.add('is-next')
    element.prepend(Object.assign(document.createElement('span'), { className: 'hud-step-next', textContent: msg.library.next }))
  }
  return element
}

function entryCard(entry: Entry, context: LayoutContext): HTMLButtonElement {
  const button = Object.assign(document.createElement('button'), { type: 'button', className: 'hud-lesson-card' })
  button.dataset.entry = entry.key
  const status = 'lesson' in entry ? context.status(entry.lesson) : ''
  const meta = [msg.library.kinds[entry.kind], entry.meta, status].filter(Boolean).join(' · ')
  button.append(
    pictogram(entry.key) ?? '',
    Object.assign(document.createElement('span'), { className: 'hud-lesson-card-title', textContent: entry.title }),
    Object.assign(document.createElement('span'), { className: 'hud-lesson-card-meta', textContent: meta }),
  )
  if (status === msg.ui.lesson.done) button.classList.add('is-done')
  button.addEventListener('click', () => ('lesson' in entry ? context.openLesson(entry.lesson) : context.startTour(entry.tour)))
  return button
}

function matches(entry: Entry, query: string): boolean {
  if (!query) return true
  const texts = [entry.title, entry.meta, ...('lesson' in entry ? entry.lesson.chapters.map((chapter) => chapter.title) : [])]
  return texts.some((text) => text.toLowerCase().includes(query))
}
