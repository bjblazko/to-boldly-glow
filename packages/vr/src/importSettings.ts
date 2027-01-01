import { SPOKEN } from './assets'
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'

// How Godot takes the assets in, written beside them (it fills in the rest): the models at full
// precision (a 4 km ground in 16 bits would step by centimetres), the pictures compressed for the
// graphics chip with mipmaps - but the small colour swatches and the dark sky left as they are.

const isPlain = (file: string) => /palette\.png$|aes_rad\.jpg$|^saturn_ring\.png$|^corona\.png$/.test(file)

const TYPES = { scene: 'PackedScene', texture: 'CompressedTexture2D', wav: 'AudioStreamWAV', cubemap_texture: 'CompressedCubemap' }
// Drawn more simply by Godot the farther off they are.
const SIMPLER_FAR_OFF = ['launcher.glb', 'eagle.glb', 'orbit-cast.glb', 'saturn.glb']

type Params = Record<string, string | number | boolean>

// Written only where they are new: what Godot has filled in stays, and it need not take in anew what
// has not changed.
function write(assets: string, file: string, importer: keyof typeof TYPES, params: Params): void {
  const lines = Object.entries(params).map(([key, value]) => `${key}=${value}\n`)
  const target = `${assets}${file}.import`
  const has = existsSync(target) ? readFileSync(target, 'utf8') : ''
  if (lines.every((line) => has.includes(`\n${line}`))) return
  writeFileSync(target, `[remap]\n\nimporter="${importer}"\ntype="${TYPES[importer]}"\n\n[deps]\n\nsource_file="res://assets/${file}"\n\n[params]\n\n${lines.join('')}`)
}

// The settings of what is no longer there.
function forget(folder: string): void {
  for (const file of readdirSync(folder)) {
    if (file.endsWith('.import') && !existsSync(folder + file.replace(/\.import$/, ''))) rmSync(folder + file)
  }
}

function writeLoops(assets: string): void {
  // The sound of space and the music loop from end to end (2: forward).
  for (const file of readdirSync(`${assets}audio`).filter((name) => /^(space|music-\w+)\.wav$/.test(name))) write(assets, `audio/${file}`, 'wav', { 'edit/loop_mode': 2, 'compress/mode': 2 })
}

export function writeImportSettings(assets: string): void {
  for (const folder of ['', 'textures/', 'audio/', ...SPOKEN.map((one) => `audio/${one}`), 'fonts/']) forget(assets + folder)
  for (const file of readdirSync(assets).filter((name) => name.endsWith('.glb'))) {
    const params = { 'meshes/generate_lods': SIMPLER_FAR_OFF.includes(file), 'meshes/create_shadow_meshes': true, 'meshes/force_disable_compression': true, 'meshes/ensure_tangents': false }
    write(assets, file, 'scene', params)
  }
  for (const file of readdirSync(`${assets}textures`)) {
    if (file.endsWith('.import') || file === 'milkyWay.png') continue
    const plain = isPlain(file)
    const params = { 'compress/mode': plain ? 0 : 2, 'mipmaps/generate': !plain || file === 'corona.png', 'detect_3d/compress_to': 0 }
    write(assets, `textures/${file}`, 'texture', params)
  }
  // Six sides, three by two (2); without mipmaps: the sky is never seen from farther off.
  write(assets, 'textures/milkyWay.png', 'cubemap_texture', { 'compress/mode': 0, 'mipmaps/generate': false, 'slices/arrangement': 2 })
  writeLoops(assets)
}
