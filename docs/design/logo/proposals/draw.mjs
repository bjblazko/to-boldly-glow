// Draws the three logo proposals (SVG) and a sheet to compare them: node docs/design/logo-proposals/draw.mjs
import { writeFileSync } from 'node:fs'
import sharp from 'sharp'
const HERE = new URL('./', import.meta.url).pathname
const at = (cx, cy, r, deg) => [cx + r * Math.cos((deg * Math.PI) / 180), cy + r * Math.sin((deg * Math.PI) / 180)]
const f = (n) => n.toFixed(1)
// A four-pointed spark.
const spark = (x, y, long, thin, fill = '#fff') => {
  const p = [0, 90, 180, 270].flatMap((a) => [at(x, y, long, a), at(x, y, thin, a + 45)])
  return `<path d="M${p.map(([a, b]) => `${f(a)} ${f(b)}`).join('L')}Z" fill="${fill}"/>`
}
const DICHROIC = '<stop offset="0" stop-color="#5eead4"/><stop offset=".35" stop-color="#7dd3fc"/><stop offset=".68" stop-color="#a78bfa"/><stop offset="1" stop-color="#f0abfc"/>'
const defs = (id) => `<defs>
<linearGradient id="${id}bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#141a3c"/><stop offset="1" stop-color="#05060f"/></linearGradient>
<linearGradient id="${id}edge" gradientUnits="userSpaceOnUse" x1="70" y1="380" x2="440" y2="130">${DICHROIC}</linearGradient>
<radialGradient id="${id}glow"><stop offset="0" stop-color="#fff"/><stop offset=".18" stop-color="#e0f2fe" stop-opacity=".85"/><stop offset=".5" stop-color="#7dd3fc" stop-opacity=".28"/><stop offset="1" stop-color="#7dd3fc" stop-opacity="0"/></radialGradient>
<radialGradient id="${id}warm"><stop offset="0" stop-color="#fff"/><stop offset=".25" stop-color="#ffe9c2" stop-opacity=".9"/><stop offset=".6" stop-color="#f0abfc" stop-opacity=".25"/><stop offset="1" stop-color="#f0abfc" stop-opacity="0"/></radialGradient>
<clipPath id="${id}tile"><rect width="512" height="512" rx="116"/></clipPath></defs>`
const tile = (id, art) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">${defs(id)}<g clip-path="url(#${id}tile)"><rect width="512" height="512" fill="url(#${id}bg)"/>${art}</g></svg>`

// A: sunrise over a planet's limb. The lit edge is a crescent: a disc, and a darker one a little lower.
const [sx, sy] = at(214, 560, 338, -66)
const horizon = tile('a', `<circle cx="214" cy="560" r="372" fill="#7dd3fc" opacity=".07"/><circle cx="214" cy="560" r="354" fill="#7dd3fc" opacity=".12"/>
<circle cx="214" cy="560" r="338" fill="url(#aedge)"/><circle cx="200" cy="592" r="338" fill="#080b1f"/>
<circle cx="${f(sx)}" cy="${f(sy)}" r="150" fill="url(#aglow)"/>${spark(sx, sy, 122, 18)}`)

// B: a total eclipse; the corona as rays, long at the Sun's equator as it is in quiet years.
const RAYS = 24
const rays = Array.from({ length: RAYS }, (_, i) => {
  const deg = (i * 360) / RAYS - 24
  const long = 158 + 56 * Math.abs(Math.cos((i * 2 * Math.PI) / RAYS)) ** 3 + (i % 2 ? 0 : 14)
  const [[x1, y1], [x2, y2]] = [at(256, 256, 140, deg), at(256, 256, long, deg)]
  return `<path d="M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}"/>`
}).join('')
const [dx, dy] = at(256, 256, 116, -45)
const corona = tile('b', `<circle cx="256" cy="256" r="235" fill="url(#bglow)" opacity=".5"/><g stroke="url(#bedge)" stroke-width="15" stroke-linecap="round">${rays}</g>
<circle cx="256" cy="256" r="112" fill="#05060f" stroke="#f4faff" stroke-width="13"/><circle cx="${f(dx)}" cy="${f(dy)}" r="74" fill="url(#bwarm)"/><circle cx="${f(dx)}" cy="${f(dy)}" r="19" fill="#fff"/>`)

// C: a G that is an orbit; its bar is the way out, to a star.
const [gx, gy] = at(248, 256, 146, -42)
const letter = tile('c', `<path d="M${f(gx)} ${f(gy)}A146 146 0 1 0 394 256L300 256" fill="none" stroke="url(#cedge)" stroke-width="46" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="268" cy="256" r="112" fill="url(#cwarm)" opacity=".9"/><circle cx="268" cy="256" r="42" fill="#fff"/>`)

const all = { 'a-horizont': horizon, 'b-korona': corona, 'c-orbit-g': letter }
for (const [name, svg] of Object.entries(all)) writeFileSync(`${HERE}${name}.svg`, svg)

const layers = []
let column = 0
for (const svg of Object.values(all)) {
  const x = 40 + column++ * 440
  for (const [size, left, top] of [[360, x, 40], [96, x, 430], [48, x + 120, 454], [32, x + 192, 462], [16, x + 248, 470]]) {
    layers.push({ input: await sharp(Buffer.from(svg), { density: 192 }).resize(size).png().toBuffer(), left, top })
  }
}
await sharp({ create: { width: 1320, height: 560, channels: 3, background: '#2b2f3a' } }).composite(layers).png().toFile(`${HERE}sheet.png`)
