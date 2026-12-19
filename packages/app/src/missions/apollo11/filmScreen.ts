import { NO_LENS_SHIFT } from '../../camera/viewpoint'
import type { FilmLook } from '../../bloom/filmLook'
import { msg } from '../../i18n/i18n'
import { isTextEntryTarget } from '../../camera/input/keyboardState'
import type { Visible } from './composition'

// The Apollo 11 film's screen: nothing of the interface, the picture between black bars at 21:9,
// shot on film (24 pictures a second, grain, a colour reversal stock), and in the lower bar the
// radio's words as subtitles - switched off and on with C (remembered). Space pauses, Escape ends
// it; moving the pointer shows a quiet button to end it and the keys, for a moment.

const ASPECT = 21 / 9
const FPS = 24
const LOOK: Omit<FilmLook, 'letterbox'> = { vignette: 0.4, grain: 0.075, grade: 0.35, occlusion: 0, reach: 0, blur: 0, stock: 1 }
const HINT_SECONDS = 2.5
const STORAGE_KEY = 'toBoldlyGlow.filmSubtitles'

export interface FilmControls {
  togglePause(): void
  close(): void
}

export class FilmScreen {
  private readonly root: HTMLElement
  private readonly subtitle: HTMLElement
  private readonly hint: HTMLElement
  private controls: FilmControls | null = null
  private hintTimer = 0
  private subtitles = stored() !== 'off'

  constructor(private readonly body: HTMLElement) {
    this.root = element('div', 'film-screen')
    this.subtitle = element('p', 'film-subtitle')
    this.hint = element('div', 'film-hint')
    const close = element('button', 'film-close') as HTMLButtonElement
    close.type = 'button'
    close.addEventListener('click', () => this.controls?.close())
    this.hint.append(element('span', 'film-keys'), close)
    this.root.append(this.subtitle, this.hint)
    this.root.hidden = true
    body.append(this.root)
  }

  get active(): boolean {
    return this.controls !== null
  }

  open(controls: FilmControls): void {
    this.controls = controls
    this.body.dataset.film = ''
    this.root.hidden = false
    const { film } = msg.missions.apollo11
    this.hint.querySelector('.film-keys')!.textContent = film.keys
    this.hint.querySelector('.film-close')!.textContent = film.end
    window.addEventListener('keydown', this.onKey)
    window.addEventListener('pointermove', this.onPointer)
    this.showHint()
  }

  close(): void {
    if (!this.controls) return
    this.controls = null
    delete this.body.dataset.film
    this.root.hidden = true
    window.removeEventListener('keydown', this.onKey)
    window.removeEventListener('pointermove', this.onPointer)
  }

  // The words on the air now (or none).
  say(words: string | null): void {
    const shown = this.subtitles ? (words ?? '') : ''
    if (this.subtitle.textContent !== shown) this.subtitle.textContent = shown
  }

  // Of the picture's height, how much shows between the bars.
  band(aspect = innerWidth / Math.max(1, innerHeight)): number {
    return Math.min(1, aspect / ASPECT)
  }

  look(): FilmLook {
    return { ...LOOK, letterbox: this.band() }
  }

  get fps(): number {
    return FPS
  }

  // The picture's part the viewer sees: between the bars, unshifted.
  room(): { lensShift: typeof NO_LENS_SHIFT; visible: Visible } {
    return { lensShift: NO_LENS_SHIFT, visible: { centre: [0, 0], half: [1, this.band()] } }
  }

  private readonly onKey = (event: KeyboardEvent) => {
    if (isTextEntryTarget(event.target) || event.ctrlKey || event.metaKey || event.altKey) return
    const action = this.keys()[event.key.toLowerCase()]
    if (!action) return
    event.preventDefault()
    action()
    this.showHint()
  }

  private keys(): Record<string, () => void> {
    return { escape: () => this.controls?.close(), ' ': () => this.controls?.togglePause(), c: () => this.toggleSubtitles() }
  }

  private readonly onPointer = () => this.showHint()

  private toggleSubtitles(): void {
    this.subtitles = !this.subtitles
    store(this.subtitles ? 'on' : 'off')
    if (!this.subtitles) this.subtitle.textContent = ''
  }

  private showHint(): void {
    this.hint.classList.add('is-shown')
    clearTimeout(this.hintTimer)
    this.hintTimer = window.setTimeout(() => this.hint.classList.remove('is-shown'), HINT_SECONDS * 1000)
  }
}

function element(tag: string, className: string): HTMLElement {
  return Object.assign(document.createElement(tag), { className })
}

function stored(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

function store(value: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, value)
  } catch {
    // Not remembered (storage off): the choice holds for this visit.
  }
}
