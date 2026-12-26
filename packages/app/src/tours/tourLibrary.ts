import { msg } from '../i18n/i18n'
import { pictogram } from '../library/pictograms'

// 'apollo11Film': the Apollo 11 tour's cinema cut.
export type TourId = 'grand' | 'voyager1' | 'voyager2' | 'apollo11' | 'apollo11Film'

// The tours the start page offers as cards (the grand tour has its own place at the top).
const MISSION_TOURS = ['voyager1', 'voyager2', 'apollo11'] as const

// The mission tours on the start page, one card each - like the lessons, for flights the narrator
// guides.
export function renderTourCards(list: HTMLElement, onPick: (tour: TourId) => void): void {
  list.replaceChildren(...MISSION_TOURS.map((tour) => tourCard(tour, onPick)))
}

function tourCard(tour: (typeof MISSION_TOURS)[number], onPick: (tour: TourId) => void): HTMLElement {
  if (tour === 'apollo11') return apolloCard(onPick)
  const { title, meta } = msg.missions[tour]
  const card = document.createElement('button')
  card.type = 'button'
  card.className = 'hud-lesson-card'
  card.dataset.tourId = tour
  const drawing = pictogram(`tour:${tour}`)
  if (drawing) card.append(drawing)
  card.append(
    Object.assign(document.createElement('span'), { className: 'hud-lesson-card-title', textContent: title }),
    Object.assign(document.createElement('span'), { className: 'hud-lesson-card-meta', textContent: meta }),
  )
  card.addEventListener('click', () => onPick(tour))
  return card
}

// Apollo 11's card offers it two ways, side by side: the tour (narrated, its text and pictures) and
// the film (its cinema cut: the picture and the sound of the time, nothing else).
export function apolloCard(onPick: (tour: TourId) => void): HTMLElement {
  const { title, film } = msg.missions.apollo11
  const card = Object.assign(document.createElement('div'), { className: 'hud-lesson-card hud-tour-choice' })
  card.dataset.tourId = 'apollo11'
  const choices = Object.assign(document.createElement('div'), { className: 'hud-tour-choices' })
  choices.append(choice(film.tour, film.tourHint, () => onPick('apollo11')), choice(film.film, film.filmHint, () => onPick('apollo11Film')))
  card.append(pictogram('tour:apollo11') ?? '', Object.assign(document.createElement('span'), { className: 'hud-lesson-card-title', textContent: title }), choices)
  return card
}

function choice(label: string, hint: string, pick: () => void): HTMLButtonElement {
  const button = Object.assign(document.createElement('button'), { type: 'button', className: 'hud-tour-choice-btn' })
  button.append(Object.assign(document.createElement('span'), { className: 'hud-tour-choice-label', textContent: label }), Object.assign(document.createElement('span'), { className: 'hud-lesson-card-meta', textContent: hint }))
  button.addEventListener('click', pick)
  return button
}
