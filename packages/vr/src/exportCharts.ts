import sharp from 'sharp'
import type { Messages } from '../../app/src/i18n/messages/en'
import type { ChapterChart } from '../../app/src/learn/lessonTypes'
import { ASSETS, json } from './assets'

// The Voyager lessons' charts, drawn as pictures the headset hangs up like its photos: the same
// data, words and colours as the web app's (learn/charts/voyagerCharts.ts).

type Point = [number, number | null]
export interface Plot {
  title: string
  series: { name: string; color: string; points: Point[] }[]
  markers: { x: number; label: string }[]
  xTicks: { x: number; label: string }[]
  yTicks: { y: number; label: string }[]
  log?: boolean
}

const WIDTH = 1280
const HEIGHT = 470
const PAD = { left: 110, right: 40, top: 100, bottom: 60 }
const [FIRST, SECOND] = ['#3987e5', '#d95926']
const MS_PER_DAY = 86_400_000

const safe = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
const write = (x: number, y: number, said: string, more = '') => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" ${more}>${safe(said)}</text>`

export function scalesOf({ series, yTicks, log }: Plot): { x: (value: number) => number; y: (value: number) => number } {
  const xs = series.flatMap(({ points }) => points.map(([x]) => x))
  const [from, to] = [Math.min(...xs), Math.max(...xs)]
  const at = log ? Math.log10 : (value: number) => value
  const [low, high] = [at(yTicks[0].y), at(yTicks[yTicks.length - 1].y)]
  return {
    x: (value) => PAD.left + ((value - from) / (to - from)) * (WIDTH - PAD.left - PAD.right),
    y: (value) => HEIGHT - PAD.bottom - ((at(value) - low) / (high - low)) * (HEIGHT - PAD.top - PAD.bottom),
  }
}

// The line breaks where nothing was measured.
export function lineThrough(points: Point[], { x, y }: ReturnType<typeof scalesOf>): string {
  let drawing = false
  return points
    .map(([at, value]) => {
      const known = value !== null && value > 0
      const step = known ? `${drawing ? 'L' : 'M'}${x(at).toFixed(1)},${y(value).toFixed(1)}` : ''
      drawing = known
      return step
    })
    .join('')
}

// An event's name right of its line - or left, where the picture ends.
const beside = (x: number, label: string) => (x > WIDTH - 180 ? write(x - 8, PAD.top + 20, label, 'text-anchor="end"') : write(x + 8, PAD.top + 20, label))

function legend(series: Plot['series']): string {
  if (series.length < 2) return ''
  return series.map(({ name, color }, i) => `<rect x="${PAD.left + i * 480}" y="58" width="34" height="6" fill="${color}"/>${write(PAD.left + 46 + i * 480, 70, name)}`).join('')
}

function drawn(plot: Plot, down: number): string {
  const scales = scalesOf(plot)
  const { x, y } = scales
  const [left, right, bottom] = [PAD.left, WIDTH - PAD.right, HEIGHT - PAD.bottom]
  const grid = plot.yTicks.map((tick) => `<path d="M${left},${y(tick.y)}H${right}" stroke="#fff" stroke-opacity=".16" stroke-width="2"/>${write(left - 14, y(tick.y) + 9, tick.label, 'text-anchor="end"')}`)
  const dates = plot.xTicks.map((tick) => write(x(tick.x), HEIGHT - 16, tick.label, 'text-anchor="middle"'))
  const events = plot.markers.map((marker) => `<path d="M${x(marker.x)},${PAD.top}V${bottom}" stroke="#fff" stroke-opacity=".45" stroke-width="2" stroke-dasharray="6 6"/>${beside(x(marker.x), marker.label)}`)
  const lines = plot.series.map(({ color, points }) => `<path d="${lineThrough(points, scales)}" fill="none" stroke="${color}" stroke-width="4" stroke-linejoin="round"/>`)
  return `<g transform="translate(0 ${down})">${write(24, 36, plot.title, 'font-size="30" fill-opacity="1"')}${legend(plot.series)}${[...grid, ...dates, ...events, ...lines].join('')}</g>`
}

interface Words {
  text: Messages['voyager']['charts']
  tag: string
}

function gravityAssist({ text, tag }: Words): Plot[] {
  const words = text.gravityAssist
  const rows = json<{ voyager2: [number, number, number][] }>('data/voyager/speeds.json').voyager2.filter(([year]) => year >= 1977.6 && year <= 1990)
  const top = Math.ceil(Math.max(...rows.flatMap(([, speed, escape]) => [speed, escape])) / 10) * 10
  const flybys = { jupiter: 1979.52, saturn: 1981.65, uranus: 1986.07, neptune: 1989.65 }
  return [
    {
      title: words.unit,
      series: [
        { name: words.speed, color: FIRST, points: rows.map(([year, speed]) => [year, speed]) },
        { name: words.escape, color: SECOND, points: rows.map(([year, , escape]) => [year, escape]) },
      ],
      markers: Object.entries(flybys).map(([planet, x]) => ({ x, label: words.flybys[planet as keyof typeof flybys] })),
      xTicks: [1978, 1980, 1982, 1984, 1986, 1988, 1990].map((x) => ({ x, label: String(x) })),
      yTicks: [0, top / 2, top].map((y) => ({ y, label: y.toLocaleString(tag) })),
    },
  ]
}

function heliopause({ text, tag }: Words): Plot[] {
  const words = text.heliopause
  const { rows } = json<{ rows: [string, number | null, number | null][] }>('data/voyager/heliopause-voyager1.json')
  const day = (iso: string) => Date.parse(iso) / MS_PER_DAY
  const label = (iso: string) => new Date(iso).toLocaleDateString(tag, { month: 'short', year: 'numeric', timeZone: 'UTC' })
  const common = { markers: [{ x: day('2012-08-25'), label: label('2012-08-25') }], xTicks: ['2012-06-01', '2012-09-01', '2012-12-01', '2013-02-01'].map((iso) => ({ x: day(iso), label: label(iso) })) }
  const powers = rows.flatMap(([, protons]) => (protons ? [Math.log10(protons)] : []))
  const [low, high] = [Math.floor(Math.min(...powers)), Math.ceil(Math.max(...powers))]
  const top = Math.ceil(Math.max(...rows.map(([, , field]) => field ?? 0)) * 10) / 10
  return [
    { ...common, title: words.protons, log: true, series: [{ name: words.protons, color: FIRST, points: rows.map(([date, protons]) => [day(date), protons]) }], yTicks: Array.from({ length: high - low + 1 }, (_, i) => ({ y: 10 ** (low + i), label: (10 ** (low + i)).toExponential(0) })) },
    { ...common, title: words.field, series: [{ name: words.field, color: FIRST, points: rows.map(([date, , field]) => [day(date), field]) }], yTicks: [0, top / 2, top].map((y) => ({ y, label: y.toLocaleString(tag, { maximumFractionDigits: 2 }) })) },
  ]
}

// Draws a chapter's chart; what hangs under it, as a photo's caption does.
export async function writeChart(chart: ChapterChart, locale: string, text: Words['text']): Promise<{ file: string; caption: string }> {
  const words = { text, tag: locale === 'de' ? 'de-DE' : 'en-GB' }
  const [plots, title, source] = chart === 'gravityAssist' ? [gravityAssist(words), text.gravityAssist.title, text.gravityAssist.source] : [heliopause(words), text.heliopause.title.voyager1, text.heliopause.source]
  const height = plots.length * HEIGHT
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${height}" font-family="Helvetica, Arial, sans-serif" font-size="26" fill="#eef4ff" fill-opacity=".85">${plots.map((plot, i) => drawn(plot, i * HEIGHT)).join('')}</svg>`
  const file = `chart-${chart}-${locale}.png`
  await sharp(Buffer.from(svg)).png().toFile(`${ASSETS}textures/photo-${file}`)
  return { file, caption: `${title}\n${source}` }
}
