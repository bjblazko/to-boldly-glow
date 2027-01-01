import type { EntryKey } from './catalog'

// A small drawing for each lesson and tour, so its card says at a glance what it is about: Eagle for
// the lesson on Eagle, Columbia for Columbia's. Line drawings on a 48 grid in the interface's own
// stroke, a part of each picked out in gold ('a': accent, 'f': a soft fill). Ours, drawn for the app.
const DRAWINGS: Partial<Record<EntryKey, string>> = {
  'lesson:saturnV': `
    <path d="M24 2v5"/><path class="a" d="M21 12l3-5 3 5z"/>
    <path d="M21 12h6v8l1.5 3v15h-9V23l1.5-3z"/><path d="M19.5 30h9M21 17h6"/>
    <path d="M19.5 33l-4 8h4M28.5 33l4 8h-4"/><path d="M21.5 38l-.8 3.5M24 38v3.5M26.5 38l.8 3.5"/>`,
  'lesson:launcher': `
    <path d="M10 36V7h7v29"/><path d="M10 7l7 7-7 7 7 7-7 7M17 7l-7 7 7 7-7 7 7 7"/>
    <path d="M17 13h4M17 22h4"/><path class="a" d="M24 12l1.5-3 1.5 3v24h-3z"/>
    <path d="M6 36h32v4H6z"/><rect x="7" y="41" width="14" height="4" rx="2"/><rect x="23" y="41" width="14" height="4" rx="2"/>`,
  'lesson:columbia': `
    <path class="a" d="M24 6l8 12H16z"/><path d="M16 18h16v16H16z"/><path d="M16 22h16"/>
    <path d="M14 25h2v4h-2zM32 25h2v4h-2z"/><path d="M20 34l-2.5 8h13L28 34"/>`,
  'lesson:columbiaCabin': `
    <path class="a" d="M4 11V4h7M37 4h7v7M44 37v7h-7M11 44H4v-7"/><g transform="translate(8.4 8.4) scale(.65)"><path class="a" d="M24 6l8 12H16z"/><path d="M16 18h16v16H16z"/><path d="M16 22h16"/>
    <path d="M14 25h2v4h-2zM32 25h2v4h-2z"/><path d="M20 34l-2.5 8h13L28 34"/></g>`,
  'lesson:eagle': `
    <path class="a" d="M18 10h12l3 5v7H15v-7z"/><path d="M22 7h4v3h-4z"/><path d="M18 15l2 3h3"/>
    <path d="M16 22h16l3 3v5l-3 2H16l-3-2v-5z"/>
    <path d="M14 29 7 41M34 29l7 12M19 32l-9 9M29 32l9 9"/><path d="M4 42h6M38 42h6"/>`,
  'lesson:eagleCabin': `
    <path class="a" d="M4 11V4h7M37 4h7v7M44 37v7h-7M11 44H4v-7"/><g transform="translate(8.4 8.4) scale(.65)"><path class="a" d="M18 10h12l3 5v7H15v-7z"/><path d="M22 7h4v3h-4z"/><path d="M18 15l2 3h3"/>
    <path d="M16 22h16l3 3v5l-3 2H16l-3-2v-5z"/>
    <path d="M14 29 7 41M34 29l7 12M19 32l-9 9M29 32l9 9"/><path d="M4 42h6M38 42h6"/></g>`,
  'lesson:apollo11': `
    <path d="M3 40c13-5 29-5 42 0"/><path d="M31 38V9"/><path class="a" d="M31 10h11v7H31z"/><path d="M31 12.5h11M31 15h11"/>
    <ellipse class="f" cx="15" cy="32" rx="3.2" ry="5.5" transform="rotate(-18 15 32)"/><path d="M12.6 30.2l4.8-1.6M13.2 33.2l4.8-1.6"/>`,
  'tour:apollo11': `
    <circle class="a" cx="10" cy="37" r="6.5"/><circle cx="37" cy="12" r="4"/>
    <path stroke-dasharray="2.2 2.4" d="M14 32C20 22 27 12 34 6.5c5-2.5 11 1 10 6.5s-7 6.5-11 5C26 21 21 30 17 38"/>`,
  'lesson:seasons': `
    <circle class="a" cx="9" cy="24" r="4"/><path class="a" d="M9 16v2M9 30v2M1 24h2M15 24h2M3.5 18.5l1.4 1.4M13.1 28.1l1.4 1.4M3.5 29.5l1.4-1.4M13.1 19.9l1.4-1.4"/>
    <circle cx="34" cy="24" r="9"/><path class="f" d="M34 15a9 9 0 0 1 0 18c3-3 4-6 4-9s-1-6-4-9z"/><path d="M30 11.5l8 25"/>`,
  'lesson:moonPhases': `
    <circle cx="7" cy="24" r="5"/><circle cx="18.5" cy="24" r="5"/><path class="f" d="M18.5 19a5 5 0 0 1 0 10 7 7 0 0 0 0-10z"/>
    <circle cx="30" cy="24" r="5"/><path class="f" d="M30 19a5 5 0 0 1 0 10z"/><circle class="a f" cx="41.5" cy="24" r="5"/>`,
  'lesson:solarEclipse': `
    <circle class="f" cx="24" cy="24" r="10"/>
    <path class="a" d="M24 9.5V5M24 43v-4.5M9.5 24H5M43 24h-4.5M13.7 13.7l-3.2-3.2M37.5 37.5l-3.2-3.2M13.7 34.3l-3.2 3.2M37.5 10.5l-3.2 3.2"/>
    <circle class="a f" cx="31.5" cy="16.5" r="1.8"/>`,
  'lesson:planetSizes': `
    <path d="M2 36h44"/><circle cx="5" cy="34" r="2"/><circle cx="11.5" cy="33" r="3"/>
    <circle class="a" cx="24" cy="26" r="10"/><path d="M15 23h18M14.6 28h18.8"/><circle cx="40" cy="30" r="6"/><path d="M31 32c4 1 14-2 17-6"/>`,
  'tour:grand': `
    <circle class="a f" cx="24" cy="24" r="4"/><circle cx="24" cy="24" r="10"/><circle cx="24" cy="24" r="16"/><circle cx="24" cy="24" r="22" stroke-dasharray="2 3"/>
    <circle class="f" cx="32" cy="18" r="1.8"/><circle class="f" cx="10" cy="31" r="2.4"/><circle class="f" cx="38" cy="40" r="2"/>`,
  'lesson:voyager': `
    <path class="a" d="M9 15h30c-3 7-9 10-15 10S12 22 9 15z"/><path d="M24 15V8"/><path d="M20 25h8v6h-8z"/>
    <path d="M28 28l16 14M20 28 7 38"/><path d="M6 36l3 3M9 34l3 3"/>`,
  'lesson:voyagerDeepDive': `
    <circle class="a" cx="24" cy="24" r="17"/><circle cx="24" cy="24" r="13"/><circle cx="24" cy="24" r="9"/><circle class="f" cx="24" cy="24" r="3"/>`,
  'tour:voyager1': `
    <circle class="a f" cx="7" cy="40" r="3.5"/><path stroke-dasharray="2.2 2.6" d="M10 38c8-4 14-7 19-12s9-12 14-21"/>
    <circle cx="20" cy="32.5" r="3.5"/><circle cx="31" cy="23" r="3"/><path d="M27 24.5c3 .5 6-1 8-3"/><path class="a" d="M40 5h4v4"/>`,
  'tour:voyager2': `
    <circle class="a f" cx="6" cy="10" r="3.5"/><path stroke-dasharray="2.2 2.6" d="M9 12c9 5 12 10 17 15s10 10 19 14"/>
    <circle cx="15" cy="17" r="3.5"/><circle cx="23" cy="24" r="3"/><circle cx="32" cy="32" r="2.4"/><circle cx="41" cy="38.5" r="2.4"/>`,
}
DRAWINGS['tour:apollo11Film'] = DRAWINGS['tour:apollo11']

const SVG = 'http://www.w3.org/2000/svg'

// The entry's drawing as an <svg>, or null for one without.
export function pictogram(key: EntryKey, className = 'hud-pict'): SVGSVGElement | null {
  const drawing = DRAWINGS[key]
  if (!drawing) return null
  const svg = document.createElementNS(SVG, 'svg')
  svg.setAttribute('viewBox', '0 0 48 48')
  svg.setAttribute('class', className)
  svg.setAttribute('aria-hidden', 'true')
  svg.innerHTML = drawing
  return svg
}

// Which entries have a drawing (for the test that every one does).
export function hasPictogram(key: EntryKey): boolean {
  return key in DRAWINGS
}
