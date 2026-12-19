import { msg } from '../i18n/i18n'

// How the start page lays out its tours and lessons, picked in More: classic (the tours, then the
// lessons on their topics' shelves), by subject (each mission's tours and lessons together), or a
// journey (outwards from Earth, a numbered step at a time, the next one to take marked).
export const START_LAYOUTS = ['classic', 'subjects', 'journey'] as const
export type StartLayout = (typeof START_LAYOUTS)[number]

const STORAGE_KEY = 'toBoldlyGlow.startLayout'

export function startLayout(): StartLayout {
  const stored = storage()?.getItem(STORAGE_KEY)
  return START_LAYOUTS.find((layout) => layout === stored) ?? 'classic'
}

function rememberLayout(layout: StartLayout): void {
  storage()?.setItem(STORAGE_KEY, layout)
}

// More's buttons, one per layout, the chosen one pressed.
export function bindStartLayoutSwitch(container: HTMLElement): void {
  const buttons = START_LAYOUTS.map((layout) => {
    const button = Object.assign(document.createElement('button'), { type: 'button', className: 'hud-segmented-btn', textContent: msg.library.layouts[layout] })
    button.dataset.layout = layout
    button.addEventListener('click', () => {
      rememberLayout(layout)
      for (const other of buttons) other.setAttribute('aria-pressed', String(other === button))
    })
    return button
  })
  for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.layout === startLayout()))
  container.replaceChildren(...buttons)
}

function storage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}
