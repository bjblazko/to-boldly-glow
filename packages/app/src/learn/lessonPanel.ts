import { makePanelDraggable, resetPanelPosition } from '../hud/draggablePanel'
import { SIDE_PANEL_MEDIA_QUERY } from './lessonFrame'
import type { LessonPlayer } from './lessonPlayer'
import { LessonSortMenu } from './lessonSortMenu'
import type { ChapterFact } from './lessonTypes'
import { LessonMedia } from './lessonMedia'
import { MenuPopover } from './menuPopover'
import { msg } from '../i18n/i18n'
import { showFurther } from '../library/further'

type Find = <T extends HTMLElement>(selector: string) => T

interface PanelElements {
  panel: HTMLElement
  title: HTMLElement
  text: HTMLElement
  facts: HTMLElement
  note: HTMLElement
  further: HTMLElement
  body: HTMLElement
  foldButton: HTMLButtonElement
  count: HTMLElement
  chapterButton: HTMLButtonElement
  chapterMenu: HTMLElement
  chapterList: HTMLElement
}

function findPanelElements(find: Find): PanelElements {
  return {
    panel: find('#lesson-panel'),
    title: find('#lesson-chapter-title'),
    text: find('#lesson-chapter-text'),
    facts: find('#lesson-chapter-facts'),
    note: find('#lesson-note'),
    further: find('#lesson-further'),
    body: find('#lesson-panel-body'),
    foldButton: find('#lesson-text-toggle'),
    count: find('#lesson-chapter-count'),
    chapterButton: find('#lesson-chapter-btn'),
    chapterMenu: find('#lesson-chapter-menu'),
    chapterList: find('#lesson-chapter-list'),
  }
}

// The lesson's text card (chapter title, text, the chapter's facts as pictograms, and the lesson's
// note on what is and isn't to scale, foldable down to its title) and the lesson dock's chapter
// controls: back, next, the chapter counter that opens a list of every chapter to jump to, and the
// Sort menu of the orders the chapters can be in.
export class LessonPanel {
  private readonly el: PanelElements
  private readonly chapterMenu: MenuPopover
  readonly sortMenu: LessonSortMenu
  private readonly media: LessonMedia
  readonly previousButton: HTMLButtonElement
  readonly nextButton: HTMLButtonElement
  readonly autoplayButton: HTMLButtonElement
  // Plays the chapter's recording from the time again (shown only where there is one).
  readonly originalButton: HTMLButtonElement
  // Set by whoever runs the lesson: a chapter picked from the list.
  onChapterPicked: (index: number) => void = () => {}

  constructor(find: Find) {
    this.el = findPanelElements(find)
    this.previousButton = find('#lesson-prev-chapter')
    this.nextButton = find('#lesson-next-chapter')
    this.autoplayButton = find('#lesson-autoplay')
    this.originalButton = find('#lesson-original-btn')
    makePanelDraggable(this.el.panel, find('#lesson-panel-grip'))
    // The side column stays put: a panel dragged aside before goes back into it.
    globalThis.matchMedia?.(SIDE_PANEL_MEDIA_QUERY).addEventListener('change', (query) => {
      if (query.matches) resetPanelPosition(this.el.panel)
    })
    this.el.foldButton.addEventListener('click', () => this.setFolded(!this.el.body.hidden))
    this.chapterMenu = new MenuPopover(this.el.chapterMenu, this.el.chapterButton)
    this.media = new LessonMedia(find('#lesson-chapter-media'))
    this.sortMenu = new LessonSortMenu({ button: find('#lesson-sort-btn'), menu: find('#lesson-sort-menu'), list: find('#lesson-sort-list') })
  }

  set visible(visible: boolean) {
    this.el.panel.hidden = !visible
    if (visible) return
    this.chapterMenu.setOpen(false)
    this.sortMenu.visible = false
  }

  // `sortingId`: the order the lesson's chapters are in (see Lesson.sortings).
  show(player: LessonPlayer, sortingId?: string): void {
    const { currentChapter: chapter, currentLesson: lesson, currentChapterIndex: index } = player
    this.el.title.textContent = chapter.title
    this.el.count.textContent = `${index + 1} / ${lesson.chapters.length}`
    this.previousButton.disabled = !player.hasPreviousChapter
    this.nextButton.disabled = !player.hasNextChapter
    this.el.text.textContent = chapter.text
    this.renderFacts(chapter.facts ?? [])
    this.originalButton.hidden = !chapter.original
    this.media.show(chapter)
    this.showNote(lesson.note)
    this.el.panel.dataset.chapterId = chapter.id
    this.el.panel.dataset.chapterKind = chapter.kind
    this.renderChapterList(lesson.chapters.map((entry) => entry.title), index)
    // In the last chapter: where to go on from here.
    showFurther(this.el.further, player.hasNextChapter ? null : `lesson:${lesson.id}`)
    this.sortMenu.show(lesson.sortings, sortingId)
  }

  private showNote(note: string | undefined): void {
    this.el.note.textContent = note ?? ''
    this.el.note.hidden = !note
  }

  private setFolded(folded: boolean): void {
    this.el.body.hidden = folded
    this.el.panel.classList.toggle('is-folded', folded)
    this.el.foldButton.setAttribute('aria-expanded', String(!folded))
    this.el.foldButton.setAttribute('aria-label', folded ? msg.ui.lesson.showText : msg.ui.lesson.hideText)
  }

  private renderFacts(facts: ChapterFact[]): void {
    this.el.facts.replaceChildren(...facts.map(renderFact))
    this.el.facts.hidden = facts.length === 0
  }

  private renderChapterList(titles: string[], current: number): void {
    const items = titles.map((title, index) => {
      const item = document.createElement('li')
      const button = Object.assign(document.createElement('button'), { type: 'button', className: 'hud-chapter-item', textContent: title })
      button.dataset.chapterIndex = String(index)
      button.addEventListener('click', () => {
        this.chapterMenu.setOpen(false)
        this.onChapterPicked(index)
      })
      if (index === current) item.setAttribute('aria-current', 'step')
      item.append(button)
      return item
    })
    this.el.chapterList.replaceChildren(...items)
  }
}

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg'

// A pictogram from index.html's icon sprite, a small label and the value.
export function renderFact(fact: ChapterFact): HTMLLIElement {
  const icon = document.createElementNS(SVG_NAMESPACE, 'svg')
  icon.setAttribute('class', 'icon')
  icon.setAttribute('aria-hidden', 'true')
  const use = document.createElementNS(SVG_NAMESPACE, 'use')
  use.setAttribute('href', `#icon-${fact.icon}`)
  icon.append(use)
  const item = Object.assign(document.createElement('li'), { className: 'hud-lesson-fact' })
  item.dataset.factIcon = fact.icon
  item.append(
    icon,
    Object.assign(document.createElement('span'), { className: 'hud-lesson-fact-label', textContent: fact.label }),
    Object.assign(document.createElement('span'), { className: 'hud-lesson-fact-value', textContent: fact.value }),
  )
  return item
}
