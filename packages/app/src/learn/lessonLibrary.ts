import type { LessonProgress } from './lessonProgress'
import type { Lesson } from './lessonTypes'
import type { LessonTopic } from './lessons/lessonCatalog'
import { msg } from '../i18n/i18n'
import { pictogram } from '../library/pictograms'
import { startLayout } from '../library/startLayout'
import { renderLayout } from '../library/startLayouts'
import type { TourId } from '../tours/tourLibrary'

export interface LessonLibraryElements {
  topics: HTMLElement
  search: HTMLInputElement
  // The start page: its data-layout says which layout it shows (see library/startLayout.ts).
  page: HTMLElement
}

// The lessons on the start page: every lesson as a card on its topic's shelf, with how many
// chapters it has and where the learner left off, narrowed down by the search box (titles and
// chapter titles). In the other layouts (More: Start page) the tours and lessons together, by
// subject or as a journey.
export class LessonLibrary {
  constructor(
    private readonly elements: LessonLibraryElements,
    private readonly shelves: readonly LessonTopic[],
    private readonly progress: LessonProgress,
    private readonly handlers: { onPick(lesson: Lesson): void; onTour(tour: TourId): void },
  ) {
    elements.search.addEventListener('input', () => this.render())
  }

  // Afresh, with an empty search box: where each lesson was left may have changed.
  reset(): void {
    this.elements.search.value = ''
    this.render()
  }

  private render(): void {
    const query = this.elements.search.value.trim().toLowerCase()
    const layout = startLayout()
    this.elements.page.dataset.layout = layout
    if (layout !== 'classic') return this.elements.topics.replaceChildren(...renderLayout(layout, { query, status: (lesson) => this.progress.status(lesson), openLesson: (lesson) => this.handlers.onPick(lesson), startTour: (tour) => this.handlers.onTour(tour) }))
    const shelves = this.shelves
      .map((topic) => ({ title: topic.title, lessons: topic.lessons.filter((lesson) => matches(lesson, query)) }))
      .filter((topic) => topic.lessons.length > 0)
      .map((topic) => this.renderShelf(topic))
    if (shelves.length === 0) shelves.push(Object.assign(document.createElement('p'), { className: 'hud-library-empty', textContent: msg.ui.lesson.noMatch }))
    this.elements.topics.replaceChildren(...shelves)
  }

  private renderShelf(topic: LessonTopic): HTMLElement {
    const shelf = document.createElement('section')
    shelf.className = 'hud-library-shelf'
    const heading = Object.assign(document.createElement('h3'), { className: 'hud-group-title', textContent: topic.title })
    const cards = document.createElement('div')
    cards.className = 'hud-library-cards'
    cards.append(...topic.lessons.map((lesson) => this.renderCard(lesson)))
    shelf.append(heading, cards)
    return shelf
  }

  private renderCard(lesson: Lesson): HTMLButtonElement {
    const card = document.createElement('button')
    card.type = 'button'
    card.className = 'hud-lesson-card'
    card.dataset.lessonId = lesson.id
    const status = this.progress.status(lesson)
    const meta = [msg.ui.lesson.chapterCount(lesson.chapters.length), status].filter(Boolean).join(' · ')
    const drawing = pictogram(`lesson:${lesson.id}`)
    if (drawing) card.append(drawing)
    card.append(
      Object.assign(document.createElement('span'), { className: 'hud-lesson-card-title', textContent: lesson.title }),
      Object.assign(document.createElement('span'), { className: 'hud-lesson-card-meta', textContent: meta }),
    )
    if (status === 'Done') card.classList.add('is-done')
    card.addEventListener('click', () => this.handlers.onPick(lesson))
    return card
  }
}

function matches(lesson: Lesson, query: string): boolean {
  if (!query) return true
  return [lesson.title, ...lesson.chapters.map((chapter) => chapter.title)].some((text) => text.toLowerCase().includes(query))
}
