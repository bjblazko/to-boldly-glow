import { msg } from '../i18n/i18n'
import type { Theme } from '../library/themes'

export interface MainMenuElements {
  dialog: HTMLElement
  // The bar's Start button.
  opener: HTMLButtonElement
  close: HTMLButtonElement
  explore: HTMLButtonElement
  toStart: HTMLButtonElement
  // Out of a single subject to all of them.
  everything: HTMLButtonElement
  title: HTMLElement
  lead: HTMLElement
  themes: HTMLElement
}

export interface MainMenuActions {
  // The subjects with their ways, afresh: where each lesson was left may have changed.
  themes(): HTMLElement[]
  opening(): void
  // Put away without a choice.
  dismissed(): void
  exploreOnOwn(): void
  toStart(): void
}

// The menu with every tour and lesson. The bar's Start button opens and closes it; its close button,
// Escape or a press outside it put it away. Picking anything closes it.
export class MainMenu {
  constructor(
    private readonly elements: MainMenuElements,
    private readonly actions: MainMenuActions,
  ) {
    elements.opener.addEventListener('click', () => (this.isOpen ? this.dismiss() : this.open()))
    elements.close.addEventListener('click', () => this.dismiss(true))
    elements.explore.addEventListener('click', () => actions.exploreOnOwn())
    elements.everything.addEventListener('click', () => this.open())
    elements.toStart.addEventListener('click', () => actions.toStart())
    // Escape here first (capturing), so it closes only the menu, not a tour running under it.
    window.addEventListener('keydown', this.onEscape, true)
    window.addEventListener('pointerdown', this.onPressOutside, true)
  }

  get isOpen(): boolean {
    return !this.elements.dialog.hidden
  }

  // With every subject, or Apollo 11 alone: its first way has the focus.
  open(only?: Extract<Theme['id'], 'apollo'>): void {
    const { dialog, opener, themes } = this.elements
    this.actions.opening()
    themes.replaceChildren(...this.actions.themes().filter((theme) => !only || theme.dataset.theme === only))
    this.showHead(only)
    dialog.hidden = false
    opener.setAttribute('aria-expanded', 'true')
    opener.classList.add('is-active')
    themes.querySelector('button')?.focus({ preventScroll: true })
  }

  private showHead(only?: Extract<Theme['id'], 'apollo'>): void {
    const { dialog, title, lead, everything } = this.elements
    dialog.toggleAttribute('data-single', only !== undefined)
    title.textContent = only ? msg.library.themes[only] : msg.library.title
    lead.textContent = only ? msg.library.apolloLead : msg.library.lead
    everything.hidden = !only
  }

  close(): void {
    const { dialog, opener } = this.elements
    dialog.hidden = true
    opener.setAttribute('aria-expanded', 'false')
    opener.classList.remove('is-active')
  }

  private dismiss(returnFocus = false): void {
    if (!this.isOpen) return
    this.close()
    if (returnFocus) this.elements.opener.focus()
    this.actions.dismissed()
  }

  private onEscape = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || !this.isOpen) return
    event.stopPropagation()
    this.dismiss(true)
  }

  private onPressOutside = (event: PointerEvent) => {
    const target = event.target as Node | null
    if (this.isOpen && !this.elements.dialog.contains(target) && !this.elements.opener.contains(target)) this.dismiss()
  }
}
