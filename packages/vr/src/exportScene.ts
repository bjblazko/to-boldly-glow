import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { apollo11Trajectory } from '../../app/src/missions/apollo11/apollo11Trajectory'
import { Apollo11Scene } from '../../app/src/missions/apollo11/apollo11Scene'
import { ASSETS, bytes, emptyAssets } from './assets'
import { exportCraft, exportSmall } from './exportCraft'
import { exportCorona } from './exportCorona'
import { exportFlare } from './exportFlare'
import { exportLaunch } from './exportLaunch'
import { exportMusic } from './exportMusic'
import { exportOrbitCast } from './exportOrbitCast'
import { exportRoutes } from './exportRoutes'
import { exportSky } from './exportSky'
import { exportSmallBodies } from './exportSmallBodies'
import { exportTexts } from './exportTexts'
import { exportTranquility } from './exportTranquility'
import { writeImportSettings } from './importSettings'
import { exportSounds } from './sounds'

// Writes the headset app's assets for Godot (godot/assets, not in git) out of the web app's own.

function apollo11(): Apollo11Scene {
  const file = (name: string) => bytes(`data/apollo11/${name}.bin`)
  return new Apollo11Scene(apollo11Trajectory({ ascent: file('ascent'), translunar: file('translunar'), lunar: file('lunar'), eagle: file('eagle'), transearth: file('transearth'), moon: file('moon') }))
}

const guides = () => {
  for (const locale of ['de', 'en']) execFileSync('npx', ['tsx', fileURLToPath(new URL('./exportGuides.ts', import.meta.url)), locale], { stdio: 'inherit' })
}
const scene = apollo11()
const PARTS: Record<string, () => void | Promise<void>> = {
  texts: exportTexts,
  flare: exportFlare,
  sounds: exportSounds,
  music: exportMusic,
  routes: exportRoutes,
  guides,
  launch: () => exportLaunch(scene),
  orbit: () => exportOrbitCast(scene),
  tranquility: () => exportTranquility(scene),
  sky: exportSky,
  small: exportSmallBodies,
  corona: exportCorona,
  craft: exportCraft,
  // The small craft in the menu.
  menu: exportSmall,
}

// `npm run export-scene -- orbit guides`: only these are written anew; without names, everything.
const asked = process.argv.slice(2)
const unknown = asked.filter((name) => !(name in PARTS))
if (unknown.length > 0) throw new Error(`no such part: ${unknown.join(', ')} (there are ${Object.keys(PARTS).join(', ')})`)
if (asked.length === 0) emptyAssets()
await Promise.all(Object.entries(PARTS).map(([name, write]) => (asked.length === 0 || asked.includes(name) ? write() : undefined)))
writeImportSettings(ASSETS)
