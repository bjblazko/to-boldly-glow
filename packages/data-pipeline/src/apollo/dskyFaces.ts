import sharp from 'sharp'

// Drawn as it glows in the tour (shown self-lit): only what is lit is bright.
// The upper half of Eagle's DSKY (the guidance computer's display and keyboard) in its states during
// the landing, drawn here: on the left the status lamps, on the right the electroluminescent display
// - COMP ACTY, PROG, VERB and NOUN, three registers. Programs and nouns: P63 with V16 N68 (ALSJ:
// "16/68" up at the first alarm), P64 with V06 N64, P66 with V06 N60, P68 (APPROX: as commonly
// given); an alarm as Aldrin called it up, V05 N09 with its code in R1 (APPROX), the PROG lamp lit.
// The registers otherwise left dark: their running numbers are not documented second by second.

export interface DskyFace {
  prog: string
  verb: string
  noun: string
  r1?: string
  progLamp?: boolean
}

export const DSKY_FACES = {
  p63: { prog: '63', verb: '16', noun: '68' },
  alarm1202: { prog: '63', verb: '05', noun: '09', r1: '01202', progLamp: true },
  p64: { prog: '64', verb: '06', noun: '64' },
  alarm1201: { prog: '64', verb: '05', noun: '09', r1: '01201', progLamp: true },
  alarm1202p64: { prog: '64', verb: '05', noun: '09', r1: '01202', progLamp: true },
  p66: { prog: '66', verb: '06', noun: '60' },
  p68: { prog: '68', verb: '06', noun: '43' },
} as const satisfies Record<string, DskyFace>

export type DskyState = keyof typeof DSKY_FACES

const [WIDTH, HEIGHT] = [600, 440]
const GREEN = '#8dff7c'
const AMBER = '#ffb347'

// The seven segments of a digit (a: top, then clockwise, g: middle), as polygons in a 1 x 2 cell.
const SEGMENTS: Record<string, [number, number][]> = {
  a: [[0.12, 0], [0.88, 0], [0.76, 0.12], [0.24, 0.12]],
  b: [[0.88, 0.02], [1, 0.14], [1, 0.9], [0.88, 0.98]],
  c: [[0.88, 1.02], [1, 1.1], [1, 1.86], [0.88, 1.98]],
  d: [[0.24, 1.88], [0.76, 1.88], [0.88, 2], [0.12, 2]],
  e: [[0, 1.1], [0.12, 1.02], [0.12, 1.98], [0, 1.86]],
  f: [[0, 0.14], [0.12, 0.02], [0.12, 0.98], [0, 0.9]],
  g: [[0.12, 1], [0.24, 0.94], [0.76, 0.94], [0.88, 1], [0.76, 1.06], [0.24, 1.06]],
}
const DIGITS: Record<string, string> = { '0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc', '5': 'afgcd', '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg' }

function digit(char: string, x: number, y: number, size: number): string {
  return [...(DIGITS[char] ?? '')].map((name) => `<polygon fill="${GREEN}" points="${SEGMENTS[name].map(([u, v]) => `${(x + u * size).toFixed(1)},${(y + v * size).toFixed(1)}`).join(' ')}"/>`).join('')
}

function number(text: string, x: number, y: number, size: number): string {
  return [...text].map((char, i) => digit(char, x + i * size * 1.45, y, size)).join('')
}

const LAMPS = [
  ['UPLINK ACTY', 'TEMP'],
  ['NO ATT', 'GIMBAL LOCK'],
  ['STBY', 'PROG'],
  ['KEY REL', 'RESTART'],
  ['OPR ERR', 'TRACKER'],
  ['', 'ALT'],
  ['', 'VEL'],
]

function lamps(face: DskyFace): string {
  const [w, h] = [118, 52]
  return LAMPS.flatMap((row, r) =>
    row.map((label, c) => {
      const [x, y] = [16 + c * (w + 10), 30 + r * (h + 6)]
      const lit = label === 'PROG' && face.progLamp
      const fill = lit ? AMBER : '#1f1f1c'
      const text = label ? `<text x="${x + w / 2}" y="${y + h / 2 + 6}" font-family="Helvetica, Arial, sans-serif" font-size="15" font-weight="bold" text-anchor="middle" fill="${lit ? '#3b2200' : '#5a5a54'}">${label}</text>` : ''
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${fill}"/>${text}`
    }),
  ).join('')
}

function label(text: string, x: number, y: number): string {
  return `<rect x="${x}" y="${y}" width="66" height="20" fill="${GREEN}"/><text x="${x + 33}" y="${y + 15}" font-family="Helvetica, Arial, sans-serif" font-size="14" font-weight="bold" text-anchor="middle" fill="#0b120b">${text}</text>`
}

function display(face: DskyFace): string {
  const x0 = 290
  const parts = [`<rect x="${x0}" y="14" width="296" height="412" rx="6" fill="#0a0d0a"/>`]
  parts.push(`<rect x="${x0 + 16}" y="30" width="80" height="58" fill="${GREEN}"/><text x="${x0 + 56}" y="55" font-family="Helvetica, Arial, sans-serif" font-size="14" font-weight="bold" text-anchor="middle" fill="#0b120b">COMP</text><text x="${x0 + 56}" y="74" font-family="Helvetica, Arial, sans-serif" font-size="14" font-weight="bold" text-anchor="middle" fill="#0b120b">ACTY</text>`)
  parts.push(label('PROG', x0 + 196, 30), number(face.prog, x0 + 200, 56, 26))
  parts.push(label('VERB', x0 + 16, 122), number(face.verb, x0 + 20, 148, 26), label('NOUN', x0 + 196, 122), number(face.noun, x0 + 200, 148, 26))
  // The registers' dividing lines, and R1 where it shows something.
  for (const y of [214, 284, 354]) parts.push(`<rect x="${x0 + 16}" y="${y}" width="264" height="3" fill="${GREEN}" opacity="0.8"/>`)
  if (face.r1) parts.push(`<rect x="${x0 + 22}" y="243" width="22" height="5" fill="${GREEN}"/><rect x="${x0 + 30.5}" y="234.5" width="5" height="22" fill="${GREEN}"/>`, number(face.r1, x0 + 56, 224, 26))
  return parts.join('')
}

export function dskyFace(face: DskyFace): Promise<Buffer> {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}"><rect width="${WIDTH}" height="${HEIGHT}" fill="#2a2b28"/>${lamps(face)}${display(face)}</svg>`
  return sharp(Buffer.from(svg)).png().toBuffer()
}
