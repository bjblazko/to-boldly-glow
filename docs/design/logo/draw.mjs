// Draws the logo, a total eclipse with its corona and diamond ring, as vectors (SVG), and puts it where it
// is used: node docs/design/logo/draw.mjs. Here: logo.svg (on its tile), mark.svg (without), small.svg
// (fewer, thicker rays, for 16 to 32 pixels) and mono.svg (one color, for print or a stencil).
import { existsSync, writeFileSync } from 'node:fs'

const HERE = new URL('./', import.meta.url)
const REPO = new URL('../../../', HERE)
const at = (radius, degrees) => [256 + radius * Math.cos((degrees * Math.PI) / 180), 256 + radius * Math.sin((degrees * Math.PI) / 180)].map((n) => n.toFixed(1))
const TILT = -24

// Long at the Sun's equator, short at its poles, as the corona is in quiet years.
function rays(count, from, width, color, further = 0) {
  const lines = Array.from({ length: count }, (_, i) => {
    const long = further + 160 + 56 * Math.abs(Math.cos((i * 2 * Math.PI) / count)) ** 3 + (i % 2 ? 0 : 14)
    const degrees = (i * 360) / count + TILT
    return `M${at(from, degrees).join(' ')}L${at(long, degrees).join(' ')}`
  })
  return `<path d="${lines.join('')}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`
}

const DEFS = `<defs>
<linearGradient id="tile" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#141a3c"/><stop offset="1" stop-color="#05060f"/></linearGradient>
<linearGradient id="corona" gradientUnits="userSpaceOnUse" x1="70" y1="380" x2="440" y2="130"><stop offset="0" stop-color="#5eead4"/><stop offset=".35" stop-color="#7dd3fc"/><stop offset=".68" stop-color="#a78bfa"/><stop offset="1" stop-color="#f0abfc"/></linearGradient>
<radialGradient id="glow"><stop offset="0" stop-color="#7dd3fc" stop-opacity=".45"/><stop offset=".5" stop-color="#7dd3fc" stop-opacity=".2"/><stop offset="1" stop-color="#7dd3fc" stop-opacity="0"/></radialGradient>
<radialGradient id="diamond"><stop offset="0" stop-color="#fff"/><stop offset=".25" stop-color="#ffe9c2" stop-opacity=".9"/><stop offset=".6" stop-color="#f0abfc" stop-opacity=".25"/><stop offset="1" stop-color="#f0abfc" stop-opacity="0"/></radialGradient>
</defs>`
const svg = (art) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">\n${art}\n</svg>\n`
const TILE = '<rect width="512" height="512" rx="116" fill="url(#tile)"/>'
const [dx, dy] = at(116, -45)
const eclipse = `<circle cx="256" cy="256" r="235" fill="url(#glow)"/>
${rays(24, 140, 15, 'url(#corona)')}
<circle cx="256" cy="256" r="112" fill="#05060f" stroke="#f4faff" stroke-width="13"/>
<circle cx="${dx}" cy="${dy}" r="74" fill="url(#diamond)"/><circle cx="${dx}" cy="${dy}" r="20" fill="#fff"/>`
const small = `${rays(12, 184, 32, 'url(#corona)', 26)}
<circle cx="256" cy="256" r="122" fill="#05060f" stroke="#f4faff" stroke-width="30"/><circle cx="${at(122, -45)[0]}" cy="${at(122, -45)[1]}" r="46" fill="#fff"/>`
const mono = `${rays(24, 140, 15, 'currentColor')}
<circle cx="256" cy="256" r="112" fill="none" stroke="currentColor" stroke-width="13"/><circle cx="${dx}" cy="${dy}" r="28" fill="currentColor"/>`

const drawings = { 'logo.svg': svg(`${DEFS}\n${TILE}\n${eclipse}`), 'mark.svg': svg(`${DEFS}\n${eclipse}`), 'small.svg': svg(`${DEFS}\n${TILE}\n${small}`), 'mono.svg': svg(mono) }
for (const [name, drawing] of Object.entries(drawings)) writeFileSync(new URL(name, HERE), drawing)

const USED = {
  'packages/app/public/logo.svg': 'logo.svg',
  'packages/app/public/favicon.svg': 'small.svg',
  'packages/vr/godot/icon.svg': 'logo.svg',
  'packages/vr/godot/logo.svg': 'mark.svg',
  'packages/app/public/logo-mark.svg': 'mark.svg',
  '../huepattl.de/src/products/to-boldly-glow/logo.svg': 'logo.svg',
}
for (const [place, name] of Object.entries(USED)) if (existsSync(new URL('./', new URL(place, REPO)))) writeFileSync(new URL(place, REPO), drawings[name])
