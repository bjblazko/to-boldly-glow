import { copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { NARRATOR_VOICES } from '../../app/src/narration/narratorVoice'
import { readModelBinary, type ModelData, type ModelDescription } from '../../app/src/spacecraft/modelFile'

// Where the assets come from (the web app's public files) and go to (godot/assets, not in git).

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url))
export const PUBLIC = path('../../app/public/')
export const ASSETS = path('../godot/assets/')
export const ROOT = path('../../../')

export const bytes = (file: string): ArrayBuffer => {
  const data = readFileSync(PUBLIC + file)
  return data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer
}
export const json = <T>(file: string) => JSON.parse(readFileSync(PUBLIC + file, 'utf8')) as T
export const model = (name: string): ModelData => readModelBinary(json<ModelDescription>(`models/${name}.json`), bytes(`models/${name}.bin`))
export const save = (file: string, data: string | Float32Array) => writeFileSync(ASSETS + file, data)
export const saveJson = (file: string, data: unknown) => save(file, JSON.stringify(data, null, 1))
export const copy = (from: string, to: string) => copyFileSync(PUBLIC + from, ASSETS + to)

// What the narrators say, each in both languages.
export const SPOKEN = NARRATOR_VOICES.flatMap((voice) => ['de', 'en'].map((locale) => `${voice}/${locale}/`))
export function copySpoken(clip: string, locale: string): void {
  for (const voice of NARRATOR_VOICES) copy(`narration/${voice}/${locale}/${clip}.mp3`, `audio/${voice}/${locale}/${clip.replaceAll('/', '-')}.mp3`)
}

// All but how Godot takes them in (importSettings.ts).
export function emptyAssets(): void {
  for (const folder of ['', 'textures/', 'audio/', ...SPOKEN.map((one) => `audio/${one}`), 'fonts/', 'licenses/']) {
    mkdirSync(ASSETS + folder, { recursive: true })
    for (const one of readdirSync(ASSETS + folder, { withFileTypes: true })) if (one.isFile() && !one.name.endsWith('.import')) rmSync(ASSETS + folder + one.name)
  }
}

// A picture no wider than the headset can show.
export async function picture(from: string, to: string, width: number): Promise<void> {
  const image = sharp(PUBLIC + from, { limitInputPixels: false })
  const { width: has } = await image.metadata()
  if (has <= width) copy(from, `textures/${to}`)
  else await image.resize({ width }).jpeg({ quality: 90 }).toFile(`${ASSETS}textures/${to}`)
}

// The pictures a model wears, under `prefix` (two models' "palette.png" are not the same).
export async function picturesOf(name: string, prefix: string, width = 1024): Promise<void> {
  const folder = name.split('/')[0]
  for (const { texture } of model(name).description.draws) {
    const file = texture.split('/').pop()!
    await picture(`models/${folder}/${texture}`, prefix + file, width)
  }
}
